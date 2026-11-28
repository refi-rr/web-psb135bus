import pg from 'pg';
import bcrypt from 'bcryptjs';
import { initialAreas, initialContent, initialFaqs, initialFeatures, initialFleet, initialTestimonials, vehicleArt } from './seed.js';

const { Pool } = pg;
export const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.POSTGRES_USER || 'bus_app',
  password: process.env.POSTGRES_PASSWORD || 'change-me',
  database: process.env.POSTGRES_DB || 'bus_cms',
  max: 10
});

export async function migrateAndSeed() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_content (
      id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      content JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS fleet (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      category VARCHAR(80) NOT NULL,
      capacity INTEGER NOT NULL CHECK (capacity > 0 AND capacity <= 200),
      price VARCHAR(100) NOT NULL,
      description TEXT NOT NULL,
      features JSONB NOT NULL DEFAULT '[]',
      image_data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS features (
      id BIGSERIAL PRIMARY KEY,
      icon VARCHAR(30) NOT NULL DEFAULT 'star',
      title VARCHAR(100) NOT NULL,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS service_areas (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS faqs (
      id BIGSERIAL PRIMARY KEY,
      question VARCHAR(240) NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS testimonials (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      role VARCHAR(120) NOT NULL,
      quote TEXT NOT NULL,
      is_sample BOOLEAN NOT NULL DEFAULT FALSE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS inquiries (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      email VARCHAR(150) NOT NULL DEFAULT '',
      trip_date VARCHAR(20) NOT NULL DEFAULT '',
      passengers INTEGER NOT NULL,
      destination VARCHAR(180) NOT NULL,
      vehicle VARCHAR(100) NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','booked','closed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id BIGSERIAL PRIMARY KEY,
      username VARCHAR(80) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash CHAR(64) PRIMARY KEY,
      admin_id BIGINT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      csrf_token CHAR(48) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON admin_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at DESC);
  `);

  await pool.query('INSERT INTO site_content (id, content) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [initialContent]);

  const { rows: contentRows } = await pool.query('SELECT content FROM site_content WHERE id=1');
  const currentContent = contentRows[0]?.content || {};
  const upgradedContent = {
    ...initialContent,
    ...currentContent,
    brand: { ...initialContent.brand, ...(currentContent.brand || {}) },
    hero: { ...initialContent.hero, ...(currentContent.hero || {}) },
    about: { ...initialContent.about, ...(currentContent.about || {}) },
    seo: { ...initialContent.seo, ...(currentContent.seo || {}) },
    gallery: Array.isArray(currentContent.gallery) && currentContent.gallery.length ? currentContent.gallery : initialContent.gallery
  };
  const isLegacySvg = (value, label) => {
    if (typeof value !== 'string' || !value.startsWith('data:image/svg+xml;base64,')) return false;
    try { return Buffer.from(value.split(',')[1], 'base64').toString('utf8').includes(label); } catch { return false; }
  };
  if (isLegacySvg(currentContent.hero?.image, 'Bus Pariwisata Premium')) upgradedContent.hero.image = initialContent.hero.image;
  if (isLegacySvg(currentContent.about?.image, 'Elf Long Custom')) upgradedContent.about.image = initialContent.about.image;
  if (currentContent.brand?.name === 'Lintas 135' && currentContent.brand?.phone === '+62 812-1350-0135') upgradedContent.brand = initialContent.brand;
  if (JSON.stringify(upgradedContent) !== JSON.stringify(currentContent)) {
    await pool.query('UPDATE site_content SET content=$1,updated_at=NOW() WHERE id=1', [upgradedContent]);
  }

  const seedCollection = async (table, rows, mapper) => {
    const { rows: [count] } = await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
    if (count.count === 0) {
      for (const [index, row] of rows.entries()) await mapper(row, index);
    }
  };

  await seedCollection('fleet', initialFleet, (item, index) => pool.query(
    `INSERT INTO fleet (name, category, capacity, price, description, features, image_data, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [item.name, item.category, item.capacity, item.price, item.description, JSON.stringify(item.features), item.image || vehicleArt(item.name, item.color, item.type), index]
  ));
  for (const item of initialFleet.filter((entry) => entry.image)) {
    await pool.query(
      `UPDATE fleet SET image_data=$1,updated_at=NOW() WHERE name=$2 AND image_data LIKE 'data:image/svg+xml;base64,%'`,
      [item.image, item.name]
    );
  }
  await seedCollection('features', initialFeatures, (item, index) => pool.query('INSERT INTO features (icon,title,description,sort_order) VALUES ($1,$2,$3,$4)', [item.icon, item.title, item.description, index]));
  await seedCollection('service_areas', initialAreas, (item, index) => pool.query('INSERT INTO service_areas (name,description,sort_order) VALUES ($1,$2,$3)', [item.name, item.description, index]));
  await seedCollection('faqs', initialFaqs, (item, index) => pool.query('INSERT INTO faqs (question,answer,sort_order) VALUES ($1,$2,$3)', [item.question, item.answer, index]));
  await seedCollection('testimonials', initialTestimonials, (item, index) => pool.query('INSERT INTO testimonials (name,role,quote,is_sample,sort_order) VALUES ($1,$2,$3,$4,$5)', [item.name, item.role, item.quote, item.isSample, index]));

  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'change-this-admin-password';
  const hash = await bcrypt.hash(password, 12);
  await pool.query('INSERT INTO admin_users (username,password_hash) VALUES ($1,$2) ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash', [username, hash]);
  await pool.query('DELETE FROM admin_sessions WHERE expires_at < NOW()');
}

export async function getPublicSite({ mediaUrls = false } = {}) {
  const [content, fleet, features, areas, faqs, testimonials] = await Promise.all([
    pool.query('SELECT content, updated_at FROM site_content WHERE id=1'),
    pool.query('SELECT id,name,category,capacity,price,description,features,image_data AS "imageData",updated_at AS "updatedAt" FROM fleet WHERE active=TRUE ORDER BY sort_order,id'),
    pool.query('SELECT id,icon,title,description FROM features WHERE active=TRUE ORDER BY sort_order,id'),
    pool.query('SELECT id,name,description FROM service_areas WHERE active=TRUE ORDER BY sort_order,id'),
    pool.query('SELECT id,question,answer FROM faqs WHERE active=TRUE ORDER BY sort_order,id'),
    pool.query('SELECT id,name,role,quote,is_sample AS "isSample" FROM testimonials WHERE active=TRUE ORDER BY sort_order,id')
  ]);
  const updatedAt = content.rows[0]?.updated_at;
  const site = { content: content.rows[0]?.content || initialContent, updatedAt, fleet: fleet.rows, features: features.rows, areas: areas.rows, faqs: faqs.rows, testimonials: testimonials.rows };
  if (!mediaUrls) return site;

  const version = (value) => value ? `?v=${encodeURIComponent(new Date(value).toISOString())}` : '';
  const publicContent = structuredClone(site.content);
  if (publicContent.hero?.image) publicContent.hero.image = `/media/content/hero/sewa-bus-pariwisata-135-trans.webp${version(updatedAt)}`;
  if (publicContent.about?.image) publicContent.about.image = `/media/content/about/interior-armada-135-trans.webp${version(updatedAt)}`;
  if (Array.isArray(publicContent.gallery)) {
    publicContent.gallery = publicContent.gallery.map((item, index) => ({ ...item, image: item.image ? `/media/content/gallery-${index}/${['kabin-nyaman','hiburan-perjalanan','keselamatan-armada'][index] || `fasilitas-${index + 1}`}.webp${version(updatedAt)}` : '' }));
  }
  const publicFleet = site.fleet.map((item) => ({
    ...item,
    imageData: `/media/fleet/${item.id}/${String(item.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}.webp${version(item.updatedAt)}`
  }));
  return { ...site, content: publicContent, fleet: publicFleet };
}

export async function getContentImage(slot) {
  const { rows } = await pool.query('SELECT content FROM site_content WHERE id=1');
  const content = rows[0]?.content || initialContent;
  if (slot === 'hero' || slot === 'about') return content[slot]?.image || '';
  const match = /^gallery-(\d+)$/.exec(slot);
  return match ? content.gallery?.[Number(match[1])]?.image || '' : '';
}

export async function getFleetImage(id) {
  const { rows } = await pool.query('SELECT image_data AS image FROM fleet WHERE id=$1 AND active=TRUE', [id]);
  return rows[0]?.image || '';
}
