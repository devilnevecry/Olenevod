// Extra screenshots for the customer presentation (checkout, admin, HoReCa, delivery city).
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const outDir = path.join(process.cwd(), "docs", "presentation", "shots");
fs.mkdirSync(outDir, { recursive: true });

function findExe() {
  const root = path.join(process.env.LOCALAPPDATA, "ms-playwright");
  if (!fs.existsSync(root)) return undefined;
  const dirs = fs.readdirSync(root).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) for (const sub of ["chrome-win64", "chrome-win"]) {
    const c = path.join(root, d, sub, "chrome.exe");
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

const cartSeed = JSON.stringify([
  { variantId: "v1a", productSlug: "steak-medalion", productName: "Стейк-медальон из оленины", label: "400 г", sku: "OL-STEAK-400", unitPriceRub: 1980, weightGrams: 400, maxStock: 24, qty: 2 },
  { variantId: "v4b", productSlug: "ground-venison", productName: "Фарш из оленины", label: "1 кг", sku: "OL-GROUND-1000", unitPriceRub: 2390, weightGrams: 1000, maxStock: 25, qty: 1 }
]);

const exe = findExe();
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
async function shot(name, setup) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("olenevod_cookie_consent", "accepted"); localStorage.setItem("olenevod_city", "Воркута"); } catch { /* ignore */ } });
  await setup(page);
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", path.relative(process.cwd(), file));
  await ctx.close();
}

await shot("checkout", async (page) => {
  await page.addInitScript((seed) => { localStorage.setItem("olenevod_cart_v1", seed); }, cartSeed);
  await page.goto(base + "/checkout", { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
});

await shot("admin", async (page) => {
  await page.goto(base + "/admin", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill("owner@olenevod.local");
  await page.getByLabel("Пароль").fill("change-me-please-123");
  await page.getByRole("button", { name: /^Войти/ }).click();
  await page.getByText(/Вы вошли как/).waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
});

await shot("horeca", async (page) => {
  await page.goto(base + "/horeca", { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
});

await shot("delivery-moscow", async (page) => {
  await page.goto(base + "/delivery/%D0%BC%D0%BE%D1%81%D0%BA%D0%B2%D0%B0", { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
});

await browser.close();
console.log("EXTRA SHOTS DONE");
