import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "docs", "screenshots");
fs.mkdirSync(outDir, { recursive: true });

const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";

function findChromiumExe() {
  if (process.env.PW_CHROMIUM_PATH && fs.existsSync(process.env.PW_CHROMIUM_PATH)) return process.env.PW_CHROMIUM_PATH;
  const pwRoot = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "ms-playwright") : "";
  if (!pwRoot || !fs.existsSync(pwRoot)) return undefined;
  const dirs = fs.readdirSync(pwRoot).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) {
    for (const sub of ["chrome-win64", "chrome-win"]) {
      const candidate = path.join(pwRoot, d, sub, "chrome.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

const exe = findChromiumExe();
console.log("chromium:", exe ?? "(playwright default)");

const pages = [
  ["home", "/"],
  ["catalog", "/catalog"],
  ["product", "/product/steak-medalion"],
  ["cart", "/cart"]
];
const viewports = [
  ["desktop-1280", { width: 1280, height: 900 }],
  ["mobile-375", { width: 375, height: 780 }]
];
const cartSeed = JSON.stringify([{
  variantId: "v1a", productSlug: "steak-medalion", productName: "Стейк-медальон из оленины",
  label: "400 г", sku: "OL-STEAK-400", unitPriceRub: 1980, qty: 2
}]);

const browser = await chromium.launch(exe ? { executablePath: exe } : {});
try {
  for (const [vpName, viewport] of viewports) {
    for (const [name, urlPath] of pages) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
      const page = await context.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("olenevod_cookie_consent", "accepted"); } catch { /* ignore */ } });
      if (name === "cart") {
        await page.addInitScript((seed) => { localStorage.setItem("olenevod_cart_v1", seed); }, cartSeed);
      }
      await page.goto(base + urlPath, { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForTimeout(600);
      const file = path.join(outDir, `${name}-${vpName}.png`);
      await page.screenshot({ path: file, fullPage: false });
      console.log("saved", path.relative(root, file));
      await context.close();
    }
  }
  console.log("SCREENSHOTS DONE");
} finally {
  await browser.close();
}
