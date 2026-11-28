// Development-only visual preview. Production always uses server/index.js + PostgreSQL.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initialAreas, initialContent, initialFaqs, initialFeatures, initialFleet, initialTestimonials, vehicleArt } from '../server/seed.js';

const app = express();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
app.use(express.json());
app.get('/api/public/site', (_req, res) => res.json({
  content: initialContent,
  fleet: initialFleet.map((item, index) => ({ ...item, id: index + 1, imageData: item.image || vehicleArt(item.name, item.color, item.type) })),
  features: initialFeatures.map((item, index) => ({ ...item, id: index + 1 })),
  areas: initialAreas.map((item, index) => ({ ...item, id: index + 1 })),
  faqs: initialFaqs.map((item, index) => ({ ...item, id: index + 1 })),
  testimonials: initialTestimonials.map((item, index) => ({ ...item, id: index + 1 }))
}));
app.post('/api/public/inquiries', (_req, res) => res.status(201).json({ success: true, inquiry: { id: 1 } }));
app.use(express.static(path.join(root, 'dist'), { index: false }));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist/index.html')));
app.listen(5006, '127.0.0.1', () => console.log('Visual mock preview ready on http://127.0.0.1:5006'));
