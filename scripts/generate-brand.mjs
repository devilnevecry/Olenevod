// Generates app icons (192/512 PNG), OG image, logo lockup and README banner
// from the official Olenevod deer-head logo files in apps/web/public:
//   favicon.svg    - minimal mark (small sizes)
//   logo.svg       - dark version (white head on near-black)
//   logo-light.svg - light version (near-black head on off-white)
// Re-runnable: node scripts/generate-brand.mjs
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pub = path.join(root, "apps/web/public");
const faviconSvg = fs.readFileSync(path.join(pub, "favicon.svg"));
const darkLogoSvg = fs.readFileSync(path.join(pub, "logo.svg"));

for (const size of [192, 512]) {
  await sharp(faviconSvg).resize(size, size).png().toFile(path.join(pub, `icon-${size}.png`));
  console.log(`icon-${size}.png`);
}

// Head mark rendered once at a large size, composited onto dark canvases
// (the dark logo file itself has a near-black background, so edges blend).
const headPng = (px) => sharp(darkLogoSvg).resize(px, px).png().toBuffer();

async function compose(baseSvg, composites, outPath, format = "png") {
  let pipeline = sharp(Buffer.from(baseSvg)).composite(composites);
  pipeline = format === "jpeg" ? pipeline.jpeg({ quality: 88 }) : pipeline.png();
  await pipeline.toFile(outPath);
  console.log(path.relative(root, outPath));
}

// --- OG image 1200x630 ---
{
  const head = await headPng(440);
  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#0B0B0C"/>
    <text x="600" y="285" font-family="Arial, sans-serif" font-size="92" font-weight="700" fill="#FFFFFF">ОЛЕНЕВОД</text>
    <text x="604" y="345" font-family="Arial, sans-serif" font-size="33" fill="#FFFFFF" opacity="0.75">оленина из Воркуты</text>
    <text x="604" y="385" font-family="Arial, sans-serif" font-size="25" fill="#FFFFFF" opacity="0.55">доставка по всей России</text>
    <rect x="604" y="415" width="120" height="6" fill="#9B2D3A"/>
    <text x="604" y="468" font-family="Arial, sans-serif" font-size="28" fill="#FFFFFF" opacity="0.55">ПСК «Оленевод» · ИНН 1103011461</text>
  </svg>`;
  await compose(base, [{ input: head, left: 90, top: 95 }], path.join(pub, "og.jpg"), "jpeg");
}

// --- Horizontal lockup PNG 1600x480 ---
{
  const head = await headPng(360);
  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="480" viewBox="0 0 1600 480">
    <rect width="1600" height="480" fill="#0B0B0C"/>
    <text x="480" y="250" font-family="Arial, sans-serif" font-size="110" font-weight="700" letter-spacing="6" fill="#FFFFFF">ОЛЕНЕВОД</text>
    <text x="484" y="315" font-family="Arial, sans-serif" font-size="34" fill="#FFFFFF" opacity="0.7">оленина из Воркуты · ПСК «Оленевод»</text>
    <rect x="484" y="340" width="110" height="5" fill="#9B2D3A"/>
  </svg>`;
  await compose(base, [{ input: head, left: 60, top: 60 }], path.join(pub, "logo-lockup.png"));
}

// --- README banner 1200x320 (docs/banner.png) ---
{
  const head = await headPng(260);
  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320">
    <rect width="1200" height="320" fill="#0B0B0C"/>
    <text x="340" y="150" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="#FFFFFF">Оленевод</text>
    <text x="342" y="205" font-family="Arial, sans-serif" font-size="30" fill="#FFFFFF" opacity="0.75">Оленина из Воркуты · ПСК «Оленевод»</text>
    <text x="342" y="250" font-family="Arial, sans-serif" font-size="22" fill="#FFFFFF" opacity="0.55">Стейки · фарш · деликатесы · КБЖУ на каждый товар</text>
  </svg>`;
  await compose(base, [{ input: head, left: 40, top: 30 }], path.join(root, "docs/banner.png"));
}
console.log("BRAND ASSETS DONE");
