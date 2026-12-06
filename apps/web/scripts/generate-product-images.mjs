/**
 * Generates the WebP illustrations of the seed products (public/images/products).
 * Run with `npm run images -w @checkout-store/web`; the output is committed.
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const SIZE = 640;
const OUTPUT_DIR = new URL('../public/images/products/', import.meta.url);

const frame = (background, body) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${background}"/>
  ${body}
</svg>`;

const ILLUSTRATIONS = {
  headphones: frame(
    '#e9e7ff',
    `<path d="M14 36v-6a18 18 0 0 1 36 0v6" fill="none" stroke="#3b2fd1" stroke-width="4" stroke-linecap="round"/>
     <rect x="10" y="34" width="10" height="16" rx="4" fill="#3b2fd1"/>
     <rect x="44" y="34" width="10" height="16" rx="4" fill="#3b2fd1"/>`,
  ),
  smartwatch: frame(
    '#e3f5eb',
    `<rect x="26" y="6" width="12" height="52" rx="4" fill="#14804a"/>
     <rect x="18" y="18" width="28" height="28" rx="8" fill="#15171c"/>
     <path d="M32 24v8l5 4" stroke="#e3f5eb" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  ),
  speaker: frame(
    '#fff3d6',
    `<rect x="18" y="8" width="28" height="48" rx="10" fill="#8a5a00"/>
     <circle cx="32" cy="38" r="10" fill="#fff3d6"/>
     <circle cx="32" cy="38" r="4" fill="#8a5a00"/>
     <circle cx="32" cy="19" r="4" fill="#fff3d6"/>`,
  ),
  keyboard: frame(
    '#fde8e8',
    `<rect x="6" y="20" width="52" height="26" rx="5" fill="#c22a2a"/>
     ${[0, 1, 2]
       .map((row) =>
         [0, 1, 2, 3, 4, 5, 6]
           .map(
             (col) =>
               `<rect x="${10 + col * 6.5}" y="${24 + row * 6.5}" width="4.5" height="4.5" rx="1" fill="#fde8e8"/>`,
           )
           .join(''),
       )
       .join('')}`,
  ),
};

await mkdir(OUTPUT_DIR, { recursive: true });
for (const [name, svg] of Object.entries(ILLUSTRATIONS)) {
  const output = new URL(`${name}.webp`, OUTPUT_DIR);
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(output.pathname);
  process.stdout.write(`Generated ${name}.webp\n`);
}
