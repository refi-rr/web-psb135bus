import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'psb_assets');
const target = path.join(root, 'server', 'assets');

const assets = [
  ['DEN_8369 (1).jpg', 'hero-bus-135-trans.webp', 1920],
  ['DEN_8195 (1).jpg', 'big-bus-135-trans.webp', 1600],
  ['DEN_8176 (1).jpg', 'medium-bus-135-trans.webp', 1600],
  ['DEN_8733 (1).jpg', 'elf-long-135-trans.webp', 1600],
  ['DEN_8807 (1).jpg', 'about-comfort-135-trans.webp', 1600],
  ['DEN_8234 (1).jpg', 'interior-premium-135-trans.webp', 1400],
  ['DEN_8307 (1).jpg', 'entertainment-bus-135-trans.webp', 1400],
  ['DEN_8249 (1).jpg', 'safety-bus-135-trans.webp', 1400]
];

await mkdir(target, { recursive: true });

for (const [input, output, width] of assets) {
  await sharp(path.join(source, input))
    .rotate()
    .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 5, smartSubsample: true })
    .toFile(path.join(target, output));
  console.log(`Prepared ${output}`);
}
