import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";
function findExe() {
  const root = path.join(process.env.LOCALAPPDATA, "ms-playwright");
  const dirs = fs.readdirSync(root).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) for (const sub of ["chrome-win64", "chrome-win"]) {
    const c = path.join(root, d, sub, "chrome.exe");
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}
const exe = findExe();
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const pages = ["/", "/catalog", "/product/steak-medalion", "/cart", "/checkout", "/account", "/admin"];
for (const urlPath of pages) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 780 } });
  const page = await ctx.newPage();
  await page.goto(base + urlPath, { waitUntil: "networkidle" });
  const report = await page.evaluate(() => {
    const els = [...document.querySelectorAll("a, button, input, select, textarea")];
    const small = els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 40;
    }).map((el) => `${el.tagName.toLowerCase()} '${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}' h=${Math.round(el.getBoundingClientRect().height)}`);
    const noName = els.filter((el) => {
      const name = el.getAttribute("aria-label") || el.textContent || "";
      const hasLabel = el.id && document.querySelector(`label[for="${el.id}"]`);
      return !name.trim() && !hasLabel && el.tagName === "BUTTON";
    }).length;
    const imgsNoAlt = [...document.querySelectorAll("img")].filter((i) => !i.getAttribute("alt") && !i.getAttribute("role")).length;
    const svgsNoHidden = [...document.querySelectorAll("svg")].filter((s) => !s.getAttribute("aria-hidden") && !s.getAttribute("role")).length;
    return { interactive: els.length, smallTouchTargets: small.slice(0, 8), buttonsWithoutName: noName, imgsNoAlt, svgsNotHidden: svgsNoHidden };
  });
  console.log(urlPath, JSON.stringify(report));
  await ctx.close();
}
await browser.close();
console.log("A11Y AUDIT DONE");
