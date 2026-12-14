import { test, expect } from "@playwright/test";

test("stock clamp: UI caps at available and API rejects oversell with item detail", async ({ page, request }) => {
  await page.goto("/product/mince-fine"); // onHand 2
  const plus = page.getByRole("button", { name: "Увеличить количество" });
  await plus.click();
  await expect(plus).toBeDisabled(); // at max (2 шт.) the + button disables
  await expect(page.getByText(/Максимум в наличии: 2 шт\./)).toBeVisible();
  await page.getByRole("button", { name: /В корзину/ }).click();
  const qty = await page.evaluate(() => {
    const raw = localStorage.getItem("olenevod_cart_v1") ?? "[]";
    return (JSON.parse(raw) as Array<{ qty: number }>).reduce((s, i) => s + i.qty, 0);
  });
  expect(qty).toBe(2);

  const res = await request.post("/api/orders", {
    data: {
      lines: [{ variantId: "v18a", qty: 99 }],
      customerName: "Тест Оверселл",
      customerPhone: "+79001234567",
      address: "Москва, Тверская, 1",
      cityName: "Москва",
      deliveryProvider: "zones",
      paymentProvider: "demo"
    }
  });
  expect(res.status()).toBe(409);
  const body = await res.json();
  expect(JSON.stringify(body)).toContain("в наличии максимум 2 шт.");
});

test("Moscow retail order: city shipping, separate consents, promo, demo pay", async ({ page }) => {
  await page.goto("/product/ground-venison");
  await page.getByRole("radio", { name: /1 кг/ }).click();
  await page.getByRole("button", { name: "Увеличить количество" }).click(); // 2 × 2390 ₽ — выше минимума OLENEVOD10
  await page.getByRole("button", { name: /В корзину/ }).click();
  await page.goto("/checkout");
  await page.getByLabel(/Имя/).fill("Московский Покупатель");
  await page.getByLabel(/Телефон/).fill("+7 916 123-45-67");
  await page.getByLabel(/Город/).fill("Москва");
  await page.getByLabel(/^Улица/).fill("Тверская");
  await page.getByLabel(/^Дом/).fill("12");
  // consents: PD + offer mandatory (first two), marketing stays unchecked
  await page.getByRole("checkbox").first().check();
  await page.getByRole("checkbox").nth(1).check();
  await expect(page.getByRole("checkbox").nth(2)).not.toBeChecked();
  await page.getByLabel(/Промокод/).fill("OLENEVOD10");
  await page.getByRole("button", { name: "Применить" }).click();
  await expect(page.getByText(/Промокод применён/)).toBeVisible();
  await page.getByRole("button", { name: /Оформить/ }).click();
  await page.waitForURL(/\/checkout\/success\?token=/);
  await page.getByRole("button", { name: /Подтвердить демо-оплату/ }).click();
  await expect(page.getByText(/Демо-оплата подтверждена/)).toBeVisible();
  await page.getByRole("link", { name: /Отследить заказ/ }).click();
  await expect(page.getByText(/Москва/)).toBeVisible();
  await expect(page.getByText(/Статус: Оплачен/)).toBeVisible();
});

test("HoReCa inquiry for 25 kg creates lead and invoice link", async ({ page }) => {
  await page.goto("/horeca");
  await page.getByLabel(/Ресторан \/ компания/).fill("Ресторан «Север»");
  await page.getByLabel(/ИНН/).fill("1103011461");
  await page.getByLabel(/Город/).fill("Москва");
  await page.getByLabel(/Контактное лицо/).fill("Шеф-повар Анна");
  await page.getByLabel(/Телефон/).fill("+7 916 555-44-33");
  await page.getByLabel(/Плановый объём/).fill("25");
  await page.getByLabel(/Какие отрубы/).fill("Вырезка, фарш");
  await page.getByRole("button", { name: /Получить счёт/ }).click();
  await expect(page.getByText(/Заявка B2B-/)).toBeVisible({ timeout: 15000 });
  const invoice = page.getByRole("link", { name: /Скачать счёт/ });
  await expect(invoice).toBeVisible();
  const href = await invoice.getAttribute("href");
  expect(href).toContain("/api/horeca/invoice?token=");
});

test("legal pages, sitemap, robots and JSON-LD carry ПСК requisites", async ({ page, request }) => {
  for (const path of ["/offer", "/privacy", "/consent", "/delivery", "/horeca", "/contacts"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
  }
  const offer = await (await request.get("/offer")).text();
  expect(offer).toContain("1103011461");
  expect(offer).toContain("Оленевод");
  const privacy = await (await request.get("/privacy")).text();
  expect(privacy).toContain("152-ФЗ");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/horeca");
  expect(sitemap).toContain("/delivery/");
  expect(sitemap).not.toContain("/admin");
  expect(sitemap).not.toContain("/checkout");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("/admin");

  await page.goto("/");
  const homeHtml = await page.content();
  expect(homeHtml).toContain("FAQPage");
  expect(homeHtml).toContain("1103011461");
  await page.goto("/product/steak-medalion");
  const productHtml = await page.content();
  expect(productHtml).toContain("BreadcrumbList");
  expect(productHtml).toContain("ПСК «Оленевод»");
});

test("delivery city page for Moscow renders ETA and prices", async ({ page }) => {
  await page.goto("/delivery/%D0%BC%D0%BE%D1%81%D0%BA%D0%B2%D0%B0");
  await expect(page.getByRole("heading", { name: /Оленина с доставкой в Москва/ })).toBeVisible();
  await expect(page.getByText(/Срок доставки/)).toBeVisible();
});
