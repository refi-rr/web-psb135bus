import crypto from 'node:crypto';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { getContentImage, getFleetImage, getPublicSite, migrateAndSeed, pool } from './db.js';
import { cleanText, safeJson, validateImageData, validateInquiry } from './validation.js';
import { renderSeoDocument, renderSitemap, resolvePublicOrigin } from './seo.js';

const app = express();
const port = Number(process.env.PORT || 5006);
const isProduction = process.env.NODE_ENV === 'production';
const cookieName = 'l135_cms_session';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(express.json({ limit: '16mb' }));
app.use(cookieParser());

function mutationOriginGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const allowed = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN).origin : `${req.protocol}://${req.get('host')}`;
    if (new URL(origin).origin !== allowed) return res.status(403).json({ error: 'Origin tidak diizinkan.' });
  } catch {
    return res.status(403).json({ error: 'Origin tidak valid.' });
  }
  next();
}
app.use('/api', mutationOriginGuard);

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.get('/api/public/site', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    res.json(await getPublicSite({ mediaUrls: true }));
  } catch (error) { next(error); }
});

function sendDataImage(res, dataUrl, filename) {
  const match = /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!match) return res.status(404).json({ error: 'Gambar tidak ditemukan.' });
  const mime = `image/${match[1]}`;
  const bytes = Buffer.from(match[2], 'base64');
  const etag = `"${crypto.createHash('sha256').update(bytes).digest('base64url')}"`;
  if (res.req.get('if-none-match') === etag) return res.status(304).end();
  res.set({
    'Content-Type': mime,
    'Content-Length': String(bytes.length),
    'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    'Content-Disposition': `inline; filename="${filename}"`,
    'X-Robots-Tag': 'index, follow',
    ETag: etag
  });
  return res.send(bytes);
}

app.get('/media/content/:slot/:filename', async (req, res, next) => {
  try { return sendDataImage(res, await getContentImage(req.params.slot), req.params.filename); } catch (error) { next(error); }
});
app.get('/media/fleet/:id/:filename', async (req, res, next) => {
  try { return sendDataImage(res, await getFleetImage(Number(req.params.id)), req.params.filename); } catch (error) { next(error); }
});

app.get('/robots.txt', (req, res) => {
  const origin = resolvePublicOrigin(req);
  res.type('text/plain').send(`User-agent: *\nAllow: /\nAllow: /media/\nDisallow: /cms\nDisallow: /api/admin/\nSitemap: ${origin}/sitemap.xml\n`);
});
app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const site = await getPublicSite({ mediaUrls: true });
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(renderSitemap(site, resolvePublicOrigin(req)));
  } catch (error) { next(error); }
});
app.get('/site.webmanifest', async (_req, res, next) => {
  try {
    const site = await getPublicSite({ mediaUrls: true });
    res.type('application/manifest+json').send({ name: `${site.content.brand?.name} - Sewa Bus & Elf`, short_name: site.content.brand?.shortName || '135 Trans', start_url: '/', display: 'standalone', lang: 'id-ID', background_color: '#fffaf6', theme_color: '#f36b21' });
  } catch (error) { next(error); }
});

const inquiryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });
app.post('/api/public/inquiries', inquiryLimiter, async (req, res, next) => {
  try {
    const { data, errors } = validateInquiry(req.body);
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });
    const result = await pool.query(
      `INSERT INTO inquiries (name,phone,email,trip_date,passengers,destination,vehicle,message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,created_at`,
      [data.name, data.phone, data.email, data.tripDate, data.passengers, data.destination, data.vehicle, data.message]
    );
    res.status(201).json({ success: true, inquiry: result.rows[0] });
  } catch (error) { next(error); }
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false });
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function requireAdmin(req, res, next) {
  try {
    const token = req.cookies[cookieName];
    if (!token) return res.status(401).json({ error: 'Sesi admin diperlukan.' });
    const result = await pool.query(
      `SELECT s.csrf_token AS "csrfToken", s.expires_at AS "expiresAt", u.id, u.username
       FROM admin_sessions s JOIN admin_users u ON u.id=s.admin_id
       WHERE s.token_hash=$1 AND s.expires_at > NOW()`,
      [hashToken(token)]
    );
    if (!result.rows[0]) return res.status(401).json({ error: 'Sesi admin berakhir.' });
    req.admin = result.rows[0];
    next();
  } catch (error) { next(error); }
}

function requireCsrf(req, res, next) {
  if (['GET', 'HEAD'].includes(req.method)) return next();
  const provided = req.get('x-csrf-token') || '';
  const expected = req.admin?.csrfToken || '';
  const valid = provided.length === expected.length && provided.length > 0 && crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  if (!valid) return res.status(403).json({ error: 'Token keamanan tidak valid. Muat ulang CMS.' });
  next();
}

app.post('/api/admin/login', loginLimiter, async (req, res, next) => {
  try {
    const username = cleanText(req.body.username, 80);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const found = await pool.query('SELECT id,username,password_hash FROM admin_users WHERE username=$1', [username]);
    const valid = found.rows[0] && await bcrypt.compare(password, found.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Username atau password tidak sesuai.' });
    const token = crypto.randomBytes(32).toString('base64url');
    const csrfToken = crypto.randomBytes(36).toString('base64url');
    await pool.query('DELETE FROM admin_sessions WHERE admin_id=$1 OR expires_at < NOW()', [found.rows[0].id]);
    await pool.query(`INSERT INTO admin_sessions (token_hash,admin_id,csrf_token,expires_at) VALUES ($1,$2,$3,NOW()+INTERVAL '12 hours')`, [hashToken(token), found.rows[0].id, csrfToken]);
    res.cookie(cookieName, token, { httpOnly: true, sameSite: 'strict', secure: process.env.COOKIE_SECURE === 'true', maxAge: 12 * 60 * 60 * 1000, path: '/' });
    res.json({ user: { id: found.rows[0].id, username }, csrfToken });
  } catch (error) { next(error); }
});

app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ user: { id: req.admin.id, username: req.admin.username }, csrfToken: req.admin.csrfToken }));
app.post('/api/admin/logout', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const token = req.cookies[cookieName];
    await pool.query('DELETE FROM admin_sessions WHERE token_hash=$1', [hashToken(token)]);
    res.clearCookie(cookieName, { path: '/' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

app.get('/api/admin/dashboard', requireAdmin, async (_req, res, next) => {
  try {
    const [site, inquiries, counts] = await Promise.all([
      getPublicSite(),
      pool.query('SELECT id,name,phone,email,trip_date AS "tripDate",passengers,destination,vehicle,message,status,created_at AS "createdAt" FROM inquiries ORDER BY created_at DESC LIMIT 200'),
      pool.query(`SELECT (SELECT COUNT(*) FROM fleet WHERE active) AS fleet, (SELECT COUNT(*) FROM inquiries WHERE status='new') AS new_leads, (SELECT COUNT(*) FROM inquiries) AS total_leads`)
    ]);
    const rawCollections = await Promise.all([
      pool.query('SELECT id,name,category,capacity,price,description,features,image_data AS "imageData",sort_order AS "sortOrder",active FROM fleet ORDER BY sort_order,id'),
      pool.query('SELECT id,icon,title,description,sort_order AS "sortOrder",active FROM features ORDER BY sort_order,id'),
      pool.query('SELECT id,name,description,sort_order AS "sortOrder",active FROM service_areas ORDER BY sort_order,id'),
      pool.query('SELECT id,question,answer,sort_order AS "sortOrder",active FROM faqs ORDER BY sort_order,id'),
      pool.query('SELECT id,name,role,quote,is_sample AS "isSample",sort_order AS "sortOrder",active FROM testimonials ORDER BY sort_order,id')
    ]);
    res.json({ ...site, fleet: rawCollections[0].rows, features: rawCollections[1].rows, areas: rawCollections[2].rows, faqs: rawCollections[3].rows, testimonials: rawCollections[4].rows, inquiries: inquiries.rows, stats: counts.rows[0] });
  } catch (error) { next(error); }
});

app.put('/api/admin/content', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const content = safeJson(req.body, null);
    if (!content?.brand?.name || !content?.hero?.title || !content?.about?.title) return res.status(400).json({ error: 'Struktur konten tidak lengkap.' });
    const contentImages = [content.hero.image, content.about.image, ...(Array.isArray(content.gallery) ? content.gallery.map((item) => item.image) : [])];
    for (const image of contentImages) {
      if (!validateImageData(image)) return res.status(400).json({ error: 'Gambar harus berupa base64 PNG/JPEG/WebP/GIF/SVG dan maksimal 4 MB.' });
    }
    await pool.query('UPDATE site_content SET content=$1,updated_at=NOW() WHERE id=1', [content]);
    res.json({ success: true, content });
  } catch (error) { next(error); }
});

const collectionConfig = {
  fleet: {
    table: 'fleet',
    fields: ['name','category','capacity','price','description','features','image_data','sort_order','active'],
    parse: (body) => ({ name: cleanText(body.name,120), category: cleanText(body.category,80), capacity: Number(body.capacity), price: cleanText(body.price,100), description: cleanText(body.description,1000), features: Array.isArray(body.features) ? body.features.map(v => cleanText(v,60)).filter(Boolean).slice(0,12) : [], image_data: body.imageData || '', sort_order: Number(body.sortOrder || 0), active: body.active !== false }),
    validate: (d) => d.name && d.category && d.capacity > 0 && d.capacity <= 200 && d.price && d.description && validateImageData(d.image_data)
  },
  features: {
    table: 'features', fields: ['icon','title','description','sort_order','active'],
    parse: (b) => ({ icon: cleanText(b.icon,30)||'star', title: cleanText(b.title,100), description: cleanText(b.description,500), sort_order:Number(b.sortOrder||0), active:b.active!==false }), validate:(d)=>d.title&&d.description
  },
  areas: {
    table: 'service_areas', fields: ['name','description','sort_order','active'],
    parse: (b) => ({ name:cleanText(b.name,120),description:cleanText(b.description,500),sort_order:Number(b.sortOrder||0),active:b.active!==false }), validate:(d)=>d.name&&d.description
  },
  faqs: {
    table: 'faqs', fields: ['question','answer','sort_order','active'],
    parse: (b) => ({ question:cleanText(b.question,240),answer:cleanText(b.answer,1500),sort_order:Number(b.sortOrder||0),active:b.active!==false }), validate:(d)=>d.question&&d.answer
  },
  testimonials: {
    table: 'testimonials', fields: ['name','role','quote','is_sample','sort_order','active'],
    parse: (b) => ({ name:cleanText(b.name,100),role:cleanText(b.role,120),quote:cleanText(b.quote,1000),is_sample:b.isSample===true,sort_order:Number(b.sortOrder||0),active:b.active!==false }), validate:(d)=>d.name&&d.role&&d.quote
  }
};

app.post('/api/admin/:collection', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const config = collectionConfig[req.params.collection];
    if (!config) return res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
    const data = config.parse(req.body);
    if (!config.validate(data)) return res.status(400).json({ error: 'Data tidak lengkap atau gambar tidak valid.' });
    const values = config.fields.map((field) => typeof data[field] === 'object' ? JSON.stringify(data[field]) : data[field]);
    const result = await pool.query(`INSERT INTO ${config.table} (${config.fields.join(',')}) VALUES (${config.fields.map((_,i)=>`$${i+1}`).join(',')}) RETURNING id`, values);
    res.status(201).json({ success:true,id:result.rows[0].id });
  } catch (error) { next(error); }
});

app.put('/api/admin/:collection/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const config = collectionConfig[req.params.collection];
    if (!config) return res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
    const data = config.parse(req.body);
    if (!config.validate(data)) return res.status(400).json({ error: 'Data tidak lengkap atau gambar tidak valid.' });
    const values = config.fields.map((field) => typeof data[field] === 'object' ? JSON.stringify(data[field]) : data[field]);
    const touchUpdatedAt = config.table === 'fleet' ? ',updated_at=NOW()' : '';
    const result = await pool.query(`UPDATE ${config.table} SET ${config.fields.map((field,i)=>`${field}=$${i+1}`).join(',')}${touchUpdatedAt} WHERE id=$${values.length+1} RETURNING id`, [...values, Number(req.params.id)]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Data tidak ditemukan.' });
    res.json({ success:true });
  } catch (error) { next(error); }
});

app.delete('/api/admin/:collection/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const config = collectionConfig[req.params.collection];
    if (!config) return res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
    await pool.query(`DELETE FROM ${config.table} WHERE id=$1`, [Number(req.params.id)]);
    res.json({ success:true });
  } catch (error) { next(error); }
});

app.patch('/api/admin/inquiries/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const status = ['new','contacted','booked','closed'].includes(req.body.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error:'Status tidak valid.' });
    await pool.query('UPDATE inquiries SET status=$1 WHERE id=$2', [status, Number(req.params.id)]);
    res.json({ success:true });
  } catch (error) { next(error); }
});

if (isProduction) {
  const distPath = path.resolve(__dirname, '../dist');
  const indexTemplate = await readFile(path.join(distPath, 'index.html'), 'utf8');
  app.use(express.static(distPath, { maxAge: '1d', index: false, setHeaders: (res, file) => { if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); } }));
  app.get(['/', '/cms', '/cms/'], async (req, res, next) => {
    try {
      const admin = req.path.startsWith('/cms');
      if (admin) res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      const site = admin ? null : await getPublicSite({ mediaUrls: true });
      res.type('html').send(renderSeoDocument(indexTemplate, site, resolvePublicOrigin(req), { admin }));
    } catch (error) { next(error); }
  });
}

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Data gambar terlalu besar. Pilih ulang gambar agar dikompresi otomatis oleh CMS.' });
  const message = isProduction ? 'Terjadi kesalahan pada server.' : error.message;
  res.status(500).json({ error: message });
});

async function start() {
  await migrateAndSeed();
  app.listen(port, '0.0.0.0', () => console.log(`135 Trans web + CMS ready on port ${port}`));
}

start().catch((error) => { console.error('Startup failed:', error); process.exit(1); });
