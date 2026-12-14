// Generates app icons (192/512 PNG) and the 1200x630 OpenGraph image from
// the hand-drawn Olenevod antler mark (original vector paths, see
// components/Brandmark.tsx). Re-runnable: node scripts/generate-brand.mjs
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pub = path.join(root, "apps/web/public");
const faviconSvg = fs.readFileSync(path.join(pub, "favicon.svg"));

for (const size of [192, 512]) {
  await sharp(faviconSvg).resize(size, size).png().toFile(path.join(pub, `icon-${size}.png`));
  console.log(`icon-${size}.png`);
}

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0B0B0C"/>
  <g transform="translate(90 105) scale(6.6)">
    <g stroke="#FBFBF9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M30 52C23 47 17 39 15 28C14 21 16 13 21 7"/>
      <path d="M16.5 33C12.5 30 10.5 25.5 10.5 20"/>
      <path d="M22 42C18 38 16 33.5 16.5 28.5"/>
      <path d="M27 48C24 44 23 39.5 24 34.5"/>
      <g transform="translate(64 0) scale(-1 1)">
        <path d="M30 52C23 47 17 39 15 28C14 21 16 13 21 7"/>
        <path d="M16.5 33C12.5 30 10.5 25.5 10.5 20"/>
        <path d="M22 42C18 38 16 33.5 16.5 28.5"/>
        <path d="M27 48C24 44 23 39.5 24 34.5"/>
      </g>
      <path d="M24 56C28 52 36 52 40 56"/>
    </g>
    <path d="M32 39.5L35.2 44L32 48.5L28.8 44Z" fill="#9B2D3A"/>
  </g>
  <text x="600" y="285" font-family="Arial, sans-serif" font-size="92" font-weight="700" fill="#FFFFFF">ОЛЕНЕВОД</text>
  <text x="604" y="345" font-family="Arial, sans-serif" font-size="33" fill="#FFFFFF" opacity="0.75">оленина из Воркуты</text>
  <text x="604" y="385" font-family="Arial, sans-serif" font-size="25" fill="#FFFFFF" opacity="0.55">доставка по всей России</text>
  <rect x="604" y="415" width="120" height="6" fill="#9B2D3A"/>
  <text x="604" y="468" font-family="Arial, sans-serif" font-size="28" fill="#FFFFFF" opacity="0.55">ПСК «Оленевод» · ИНН 1103011461</text>
</svg>`;
await sharp(Buffer.from(ogSvg)).jpeg({ quality: 88 }).toFile(path.join(pub, "og.jpg"));
console.log("og.jpg");
