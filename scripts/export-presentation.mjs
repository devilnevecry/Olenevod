// Exports the HTML deck (docs/presentation/index.html) to PDF and per-slide PNGs.
// Usage: node scripts/export-presentation.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const deckPath = path.join(root, "docs/presentation/index.html");
const pdfPath = path.join(root, "docs/presentation/Olenevod-presentation.pdf");
const slidesDir = process.env.SLIDES_TMP || path.join(os.tmpdir(), "kilo", "slides");
fs.mkdirSync(slidesDir, { recursive: true });

function findExe() {
  const pwRoot = path.join(process.env.LOCALAPPDATA, "ms-playwright");
  if (!fs.existsSync(pwRoot)) return undefined;
  const dirs = fs.readdirSync(pwRoot).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) for (const sub of ["chrome-win64", "chrome-win"]) {
    const c = path.join(pwRoot, d, sub, "chrome.exe");
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

const exe = findExe();
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await page.goto("file://" + deckPath.replace(/\\/g, "/"), { waitUntil: "load" });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  for (const el of document.querySelectorAll(".nav, .count, .progress")) el.style.display = "none";
});

const sections = page.locator("section.slide");
const count = await sections.count();
console.log("slides:", count);
for (let i = 0; i < count; i++) {
  const file = path.join(slidesDir, `slide-${String(i + 1).padStart(2, "0")}.png`);
  await sections.nth(i).screenshot({ path: file });
  console.log("saved", file);
}

await page.emulateMedia({ media: "print" });
await page.pdf({ path: pdfPath, width: "297mm", height: "167mm", printBackground: true, preferCSSPageSize: true });
console.log("saved", pdfPath);
await browser.close();
