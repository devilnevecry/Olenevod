// Process downloaded free photos into storefront images (1200x780 JPEG).
// Source dir: PHOTO_SRC_DIR (default: %TEMP%/kilo/candidates). Re-runnable.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const SRC = process.env.PHOTO_SRC_DIR || path.join(os.tmpdir(), "kilo", "candidates");
const OUT = path.join(process.cwd(), "apps/web/public/demo");
fs.mkdirSync(OUT, { recursive: true });

// slug -> { src, crop?: [x0,y0,w,h] fractions, kind }
export const PHOTO_MAP = {
  "steak-medalion": { src: "fillet-fresh.jpg", kind: "serving" },
  "fillet-thick": { src: "ribeye-prep.jpg", kind: "raw" },
  "rump-steak": { src: "ribeye-raw.jpg", kind: "raw", crop: [0.30, 0.18, 0.48, 0.56] },
  "ground-venison": { src: "minced-meat.jpg", kind: "raw" },
  "stew-cuts": { src: "meat-cuts-market.jpg", kind: "raw", crop: [0.28, 0.16, 0.54, 0.80] },
  "shoulder-roast": { src: "venison-raw-shoulder.jpg", kind: "raw" },
  "sausage-smoked": { src: "salami-plate.jpg", kind: "ready" },
  "jerky": { src: "jerky.jpg", kind: "ready", crop: [0, 0, 0.72, 1] },
  "prosciutto": { src: "prosciutto.jpg", kind: "ready" },
  "tongue": { src: "tongue-prep.jpg", kind: "ready" },
  "liver": { src: "liver-raw.jpg", kind: "raw" },
  "gift-family": { src: "dried-meat-rack.jpg", kind: "ready" },
  "gift-grill": { src: "pexels-steak-cooked.jpg", kind: "serving" },
  "gift-tasting": { src: "biltong.jpg", kind: "ready" },
  "ribeye-edge": { src: "ribeye-raw.jpg", kind: "raw", crop: [0.05, 0.16, 0.42, 0.60] },
  "mince-fine": { src: "minced-beef.jpg", kind: "raw", crop: [0.22, 0, 0.78, 1] },
  "smoked-ribs": { src: "smoked-meat.jpg", kind: "ready" },
  "kidney": { src: "kidney-beef.jpg", kind: "raw" },
  "steak-mini": { src: "ribeye-raw.jpg", kind: "raw", crop: [0.50, 0.20, 0.44, 0.52] }
};

for (const [slug, spec] of Object.entries(PHOTO_MAP)) {
  const input = path.join(SRC, spec.src);
  if (!fs.existsSync(input)) { console.log("MISSING", input); continue; }
  let img = sharp(input);
  const meta = await img.metadata();
  if (spec.crop && meta.width && meta.height) {
    const [x0, y0, w, h] = spec.crop;
    img = img.extract({
      left: Math.round(meta.width * x0),
      top: Math.round(meta.height * y0),
      width: Math.round(meta.width * w),
      height: Math.round(meta.height * h)
    });
  }
  const outPath = path.join(OUT, `${slug}.jpg`);
  await img.resize(1200, 780, { fit: "cover", position: "centre" }).jpeg({ quality: 82 }).toFile(outPath);
  const size = fs.statSync(outPath).size;
  console.log("processed", slug, size);
}
console.log("PHOTOS DONE");
