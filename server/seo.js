const htmlEscape = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const xmlEscape = (value = '') => htmlEscape(value);

export function resolvePublicOrigin(req) {
  const configured = process.env.PUBLIC_URL || process.env.APP_ORIGIN;
  try { if (configured) return new URL(configured).origin; } catch { /* use request origin */ }
  return `${req.protocol}://${req.get('host')}`;
}

function absolute(origin, url) {
  return new URL(url, `${origin}/`).href;
}

function fallbackMarkup(site, origin) {
  const { content, fleet, features, areas } = site;
  const hero = content.hero || {};
  return `<main class="seo-fallback">
    <header><a href="/">${htmlEscape(content.brand?.name)}</a></header>
    <section><h1>${htmlEscape(hero.title)} ${htmlEscape(hero.accent)}</h1><p>${htmlEscape(hero.description)}</p>${hero.image ? `<img src="${htmlEscape(absolute(origin, hero.image))}" alt="${htmlEscape(hero.alt || 'Bus pariwisata 135 Trans')}" width="1200" height="800">` : ''}<p><a href="#armada">Lihat armada</a> <a href="#pesan">Cek ketersediaan</a></p></section>
    <section id="armada"><h2>Pilihan bus pariwisata dan elf</h2>${fleet.map((item) => `<article><h3>${htmlEscape(item.name)}</h3><p>${htmlEscape(item.description)} Kapasitas ${htmlEscape(item.capacity)} penumpang.</p><img src="${htmlEscape(absolute(origin, item.imageData))}" alt="${htmlEscape(`${item.name} ${content.brand?.name || ''}`)}" width="800" height="533" loading="lazy"></article>`).join('')}</section>
    <section><h2>Layanan perjalanan rombongan</h2>${features.map((item) => `<article><h3>${htmlEscape(item.title)}</h3><p>${htmlEscape(item.description)}</p></article>`).join('')}</section>
    <section><h2>Area layanan perjalanan</h2>${areas.map((item) => `<article><h3>${htmlEscape(item.name)}</h3><p>${htmlEscape(item.description)}</p></article>`).join('')}</section>
  </main>`;
}

export function renderSeoDocument(template, site, origin, { admin = false } = {}) {
  if (admin) {
    return template
      .replace(/<title>.*?<\/title>/i, '<title>CMS 135 Trans</title>')
      .replace('</head>', '<meta name="robots" content="noindex,nofollow,noarchive"></head>');
  }

  const { content, fleet, faqs } = site;
  const title = content.seo?.title || `${content.brand?.name || '135 Trans'} | Sewa Bus & Elf`;
  const description = content.seo?.description || content.hero?.description || '';
  const canonical = `${origin}/`;
  const image = absolute(origin, content.hero?.image || '/');
  const phone = String(content.brand?.phone || '').replace(/[^+\d]/g, '');
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${canonical}#organization`, name: content.brand?.legalName || content.brand?.name, alternateName: content.brand?.name, url: canonical, logo: image, image, telephone: phone, email: content.brand?.email, address: content.brand?.address },
      { '@type': 'WebSite', '@id': `${canonical}#website`, url: canonical, name: content.brand?.name, inLanguage: 'id-ID', publisher: { '@id': `${canonical}#organization` } },
      { '@type': 'Service', '@id': `${canonical}#service`, name: 'Sewa bus pariwisata dan elf', serviceType: 'Sewa bus pariwisata, elf, dan transportasi rombongan', provider: { '@id': `${canonical}#organization` }, areaServed: site.areas.map((area) => area.name), description, image: fleet.slice(0, 4).map((item) => absolute(origin, item.imageData)) },
      { '@type': 'FAQPage', mainEntity: faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) }
    ]
  };
  const tags = `
    <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
    <meta name="keywords" content="${htmlEscape(content.seo?.keywords || '')}">
    <link rel="canonical" href="${htmlEscape(canonical)}">
    <link rel="manifest" href="/site.webmanifest">
    <meta property="og:type" content="website"><meta property="og:locale" content="id_ID"><meta property="og:site_name" content="${htmlEscape(content.brand?.name)}">
    <meta property="og:title" content="${htmlEscape(title)}"><meta property="og:description" content="${htmlEscape(description)}"><meta property="og:url" content="${htmlEscape(canonical)}"><meta property="og:image" content="${htmlEscape(image)}"><meta property="og:image:alt" content="${htmlEscape(content.hero?.alt || '')}">
    <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${htmlEscape(title)}"><meta name="twitter:description" content="${htmlEscape(description)}"><meta name="twitter:image" content="${htmlEscape(image)}">
    <script type="application/ld+json">${JSON.stringify(graph).replaceAll('<', '\\u003c')}</script>`;
  return template
    .replace(/<title>.*?<\/title>/i, `<title>${htmlEscape(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${htmlEscape(description)}">`)
    .replace('</head>', `${tags}</head>`)
    .replace('<div id="root"></div>', `<div id="root">${fallbackMarkup(site, origin)}</div>`);
}

export function renderSitemap(site, origin) {
  const images = [site.content.hero?.image, site.content.about?.image, ...(site.content.gallery || []).map((item) => item.image), ...site.fleet.map((item) => item.imageData)].filter(Boolean);
  const imageNodes = images.map((url) => `<image:image><image:loc>${xmlEscape(absolute(origin, url))}</image:loc></image:image>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>${xmlEscape(`${origin}/`)}</loc><lastmod>${new Date(site.updatedAt || Date.now()).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${imageNodes}</url></urlset>`;
}

export { htmlEscape };
