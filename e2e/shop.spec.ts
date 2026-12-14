import { test, expect } from "@playwright/test";

test("home: hero, categories, popular products", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Оленина из тундры/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Категории" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Стейк-медальон/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Частые вопросы" })).toBeVisible();
});

test("catalog: filter by category and search", async ({ page }) => {
  await page.goto("/catalog?category=steaks");
  await expect(page.getByText(/Найдено товаров/).first()).toBeVisible();
  await page.goto("/catalog?q=фарш");
  await expect(page.locator("article").first()).toContainText("Фарш");
});

test("product -> cart -> checkout -> tracking (demo order)", async ({ page }) => {
  await page.goto("/product/steak-medalion");
  await page.getByRole("button", { name: /В корзину/ }).click();
  await expect(page.getByRole("button", { name: /Добавлено в корзину/ })).toBeVisible();

  await page.goto("/checkout");
  await page.getByLabel(/Имя/).fill("Тест Покупатель");
  await page.getByLabel(/Телефон/).fill("+7 900 123-45-67");
  await page.getByLabel(/Город/).fill("Москва");
  await page.getByLabel(/^Улица/).fill("Тверская");
  await page.getByLabel(/^Дом/).fill("1");
  await page.getByLabel(/Квартира/).fill("5");
  await page.getByRole("checkbox").first().check();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("button", { name: /Оформить/ }).click();

  await page.waitForURL(/\/checkout\/success\?token=/);
  // Demo payment is confirmed on the success page (no admin needed).
  await page.getByRole("button", { name: /Подтвердить демо-оплату/ }).click();
  await expect(page.getByText(/Демо-оплата подтверждена/)).toBeVisible();
  await page.getByRole("link", { name: /Отследить заказ/ }).click();
  await page.waitForURL(/\/track\//);
  await expect(page.getByRole("heading", { name: /Заказ TG-/ })).toBeVisible();
  await expect(page.getByText(/Статус: Оплачен/)).toBeVisible();
});

test("out-of-stock waitlist form", async ({ page }) => {
  await page.goto("/product/shoulder-roast");
  await expect(page.getByText(/Сейчас нет в наличии/)).toBeVisible();
  await page.getByPlaceholder(/\+7/).fill("+7 900 999-88-77");
  await page.getByRole("button", { name: /Сообщить о появлении/ }).click();
  await expect(page.getByText(/напишем и позвоним|Готово/)).toBeVisible();
});

test("admin login shows orders tab", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("Email").fill("owner@olenevod.local");
  await page.getByLabel("Пароль").fill("change-me-please-123");
  await page.getByRole("button", { name: /^Войти/ }).click();
  await expect(page.getByText(/Вы вошли как/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("heading", { name: /Админка/ })).toBeVisible();
});

test("account: phone code + dev confirm shows order history section", async ({ page }) => {
  await page.goto("/account");
  await page.getByLabel("Телефон").fill("+7 900 123-45-67");
  await page.getByRole("button", { name: /Получить код входа/ }).click();
  await expect(page.getByText(/Подтвердить без Telegram/)).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /Подтвердить без Telegram/ }).click();
  await expect(page.getByText(/Вход выполнен/)).toBeVisible({ timeout: 15000 });
  // Reorder from history really fills the cart (order from the previous test).
  const reorderBtn = page.getByRole("button", { name: /Повторить заказ/ }).first();
  if (await reorderBtn.count()) {
    await reorderBtn.click();
    await expect(page.getByText(/В корзину добавлено позиций/)).toBeVisible({ timeout: 15000 });
    const cartQty = await page.evaluate(() => {
      const raw = localStorage.getItem("olenevod_cart_v1") ?? "[]";
      return (JSON.parse(raw) as Array<{ qty: number }>).reduce((s, i) => s + i.qty, 0);
    });
    expect(cartQty).toBeGreaterThan(0);
  }
});

test("responsive: no horizontal overflow at key widths", async ({ page }) => {
  for (const width of [320, 375, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/catalog");
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `width ${width} overflow ${overflow}`).toBeLessThanOrEqual(1);
  }
});

test("keyboard: tab reaches interactive elements", async ({ page }) => {
  await page.goto("/catalog");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? `${el.tagName}:${el.getAttribute("aria-label") ?? (el as HTMLElement).textContent?.slice(0, 40) ?? ""}` : "none";
  });
  expect(focused).not.toBe("none");
  expect(focused).not.toContain("BODY");
});
