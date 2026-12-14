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
    <g stroke="#FBFBF9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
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
    <path d="M32 40.5L34.6 44L32 47.5L29.4 44Z" fill="#9B2D3A"/>
  </g>
  <text x="600" y="285" font-family="Arial, sans-serif" font-size="92" font-weight="700" fill="#FFFFFF">ОЛЕНЕВОД</text>
  <text x="604" y="345" font-family="Arial, sans-serif" font-size="33" fill="#FFFFFF" opacity="0.75">оленина из Воркуты</text>
  <text x="604" y="385" font-family="Arial, sans-serif" font-size="25" fill="#FFFFFF" opacity="0.55">доставка по всей России</text>
  <rect x="604" y="415" width="120" height="6" fill="#9B2D3A"/>
  <text x="604" y="468" font-family="Arial, sans-serif" font-size="28" fill="#FFFFFF" opacity="0.55">ПСК «Оленевод» · ИНН 1103011461</text>
</svg>`;
await sharp(Buffer.from(ogSvg)).jpeg({ quality: 88 }).toFile(path.join(pub, "og.jpg"));
console.log("og.jpg");


// --- Full logo lockups (mark + wordmark), dark and light ---
const LEFT = [
  "M30 52C23 47 17 39 15 28C14 21 16 13 21 7",
  "M16.5 33C12.5 30 10.5 25.5 10.5 20",
  "M22 42C18 38 16 33.5 16.5 28.5",
  "M27 48C24 44 23 39.5 24 34.5"
];
function markGroup(stroke, tx = 0, ty = 0, scale = 1) {
  const paths = LEFT.map((d) => `<path d="${d}"/>`).join("");
  return `<g transform="translate(${tx} ${ty}) scale(${scale})">
    <g stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
      ${paths}
      <g transform="translate(64 0) scale(-1 1)">${paths}</g>
      <path d="M24 56C28 52 36 52 40 56"/>
    </g>
    <path d="M32 40.5L34.6 44L32 47.5L29.4 44Z" fill="#9B2D3A"/>
  </g>`;
}

// Dark tile logo (primary): rounded square, white mark
const logoDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
  <rect width="640" height="640" rx="140" fill="#0B0B0C"/>
  ${markGroup("#FBFBF9", 96, 96, 7)}
</svg>`;
fs.writeFileSync(path.join(pub, "logo.svg"), logoDarkSvg);

// Light logo for documents/print: dark ink mark on transparent
const logoLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
  ${markGroup("#1D1D1F", 96, 96, 7)}
</svg>`;
fs.writeFileSync(path.join(pub, "logo-light.svg"), logoLightSvg);

// Horizontal lockup PNG: mark tile + ОЛЕНЕВОД wordmark (for presentations/docs)
const lockupSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="480" viewBox="0 0 1600 480">
  <rect width="1600" height="480" fill="#0B0B0C"/>
  ${markGroup("#FBFBF9", 60, 60, 5.6)}
  <text x="480" y="250" font-family="Arial, sans-serif" font-size="110" font-weight="700" letter-spacing="6" fill="#FFFFFF">ОЛЕНЕВОД</text>
  <text x="484" y="315" font-family="Arial, sans-serif" font-size="34" fill="#FFFFFF" opacity="0.7">оленина из Воркуты · ПСК «Оленевод»</text>
  <rect x="484" y="340" width="110" height="5" fill="#9B2D3A"/>
</svg>`;
await sharp(Buffer.from(lockupSvg)).png().toFile(path.join(pub, "logo-lockup.png"));
console.log("logo.svg, logo-light.svg, logo-lockup.png");
