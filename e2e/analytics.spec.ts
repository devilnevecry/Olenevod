import { test, expect } from "@playwright/test";

test("analytics (Yandex + Google) load only after cookie consent", async ({ page }) => {
  // Configure counters as OWNER via API (prod server seeds default admin when env unset).
  const login = await page.request.post("/api/auth/login", {
    data: { email: "owner@olenevod.local", password: "change-me-please-123" }
  });
  expect(login.status()).toBe(200);
  const cookies = await page.context().cookies();
  const csrf = cookies.find((c) => c.name === "olenevod_csrf")?.value ?? "";
  expect(csrf).toBeTruthy();
  const patch = await page.request.patch("/api/admin/settings", {
    headers: { "x-csrf-token": csrf },
    data: { yandexMetrikaId: "12345678", googleAnalyticsId: "G-TEST123456" }
  });
  expect(patch.status()).toBe(200);

  await page.goto("/");
  // Before consent: no analytics scripts at all.
  await expect(page.locator('script[src*="mc.yandex.ru"]')).toHaveCount(0);
  await expect(page.locator('script[src*="googletagmanager.com"]')).toHaveCount(0);

  await page.getByRole("button", { name: /Принять всё/ }).click();

  await expect(page.locator('script[src*="mc.yandex.ru"]')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('script[src*="googletagmanager.com"]')).toHaveCount(1, { timeout: 15000 });
});
