// Dev-mode check (P0-1): CSP must allow unsafe-eval in dev, hydration must
// work: variant switch changes price, add-to-cart writes localStorage,
// cart drawer opens. Run against a `next dev` instance.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const base = process.env.DEV_BASE_URL ?? "http://localhost:3001";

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

const health = await fetch(base + "/api/health");
console.log("health:", health.status, await health.text());
const homeRes = await fetch(base + "/");
const csp = homeRes.headers.get("content-security-policy") ?? "";
console.log("CSP has unsafe-eval:", csp.includes("unsafe-eval"));

const exe = findExe();
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const errors = [];
const page = await browser.newPage();
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(base + "/product/steak-medalion", { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// variant switch 400g -> 800g changes displayed price
const priceBefore = await page.locator("p.tnum.mt-4, div p.tnum").first().textContent().catch(() => "");
await page.getByRole("radio", { name: /800/ }).click();
await page.waitForTimeout(400);
const bodyText = await page.textContent("body");
console.log("800g price visible:", bodyText.includes("3 760"));

// add to cart writes localStorage
await page.getByRole("button", { name: /В корзину/ }).click();
await page.waitForTimeout(500);
const cart = await page.evaluate(() => localStorage.getItem("olenevod_cart_v1"));
console.log("localStorage cart:", cart);

// cart drawer opens from header
await page.getByRole("button", { name: /Корзина, товаров:/ }).click();
await page.waitForTimeout(500);
const drawerVisible = await page.getByRole("dialog", { name: "Корзина" }).isVisible().catch(() => false);
console.log("cart drawer visible:", drawerVisible);

const cspErrors = errors.filter((e) => e.toLowerCase().includes("content security policy"));
console.log("console/page errors total:", errors.length);
console.log("CSP errors:", cspErrors.length, cspErrors.slice(0, 2));
await browser.close();
const ok = csp.includes("unsafe-eval") && cspErrors.length === 0 && Boolean(cart?.includes("v1b")) && drawerVisible;
console.log(ok ? "DEV CHECK PASS" : "DEV CHECK FAIL");
process.exit(ok ? 0 : 1);
