import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSeoDocument, renderSitemap } from '../server/seo.js';

const site = {
  updatedAt: '2026-11-03T00:00:00.000Z',
  content: {
    brand: { name: '135 Trans', legalName: 'PT PSB Satu Tiga Lima Trans', phone: '+62 812 0000', email: 'halo@example.test', address: 'Indonesia' },
    hero: { title: 'Sewa Bus & Elf', accent: 'Nyaman', description: 'Perjalanan rombongan.', image: '/media/content/hero/bus.webp?v=1', alt: 'Bus premium' },
    about: { image: '/media/content/about/interior.webp?v=1' },
    gallery: [],
    seo: { title: 'Sewa Bus | 135 Trans', description: 'Sewa bus pariwisata dan elf.', keywords: 'sewa bus, sewa elf' }
  },
  fleet: [{ id: 1, name: 'Big Bus', capacity: 50, description: 'Bus besar.', imageData: '/media/fleet/1/big-bus.webp?v=1' }],
  features: [{ title: 'Terawat', description: 'Pemeriksaan rutin.' }],
  areas: [{ name: 'Jawa', description: 'Rute di Pulau Jawa.' }],
  faqs: [{ question: 'Bagaimana memesan?', answer: 'Hubungi kami.' }]
};

test('landing HTML contains crawlable content, canonical, social tags, and JSON-LD', () => {
  const template = '<html><head><meta name="description" content="old"><title>Old</title></head><body><div id="root"></div></body></html>';
  const html = renderSeoDocument(template, site, 'https://135trans.example');
  assert.match(html, /<h1>Sewa Bus &amp; Elf Nyaman<\/h1>/);
  assert.match(html, /rel="canonical" href="https:\/\/135trans\.example\/"/);
  assert.match(html, /property="og:image"/);
  assert.match(html, /"@type":"Service"/);
  assert.match(html, /\/media\/fleet\/1\/big-bus\.webp/);
});

test('CMS HTML is explicitly excluded from search indexing', () => {
  const template = '<html><head><title>Old</title></head><body><div id="root"></div></body></html>';
  const html = renderSeoDocument(template, null, 'https://135trans.example', { admin: true });
  assert.match(html, /noindex,nofollow,noarchive/);
  assert.doesNotMatch(html, /seo-fallback/);
});

test('sitemap includes canonical page and crawlable image URLs', () => {
  const xml = renderSitemap(site, 'https://135trans.example');
  assert.match(xml, /<loc>https:\/\/135trans\.example\/<\/loc>/);
  assert.match(xml, /<image:loc>https:\/\/135trans\.example\/media\/content\/hero\/bus\.webp\?v=1<\/image:loc>/);
  assert.match(xml, /<image:loc>https:\/\/135trans\.example\/media\/fleet\/1\/big-bus\.webp\?v=1<\/image:loc>/);
});
