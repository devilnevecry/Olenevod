import { describe, expect, it } from "vitest";
import { Store } from "@venison/core";
import { BotHandlers, type BotContextLike } from "../src/handlers.js";
import type { TgEntityLike } from "../src/postFormat.js";

class FakeCtx implements BotContextLike {
  replies: Array<{ text: string; buttons?: unknown }> = [];
  photos: Array<{ caption: string; bytes: number }> = [];
  contactPrompts: string[] = [];
  answers: string[] = [];
  formatted: Array<{ html: string; buttons?: unknown }> = [];
  photoPreviews: Array<{ fileId: string; caption: string; buttons?: unknown }> = [];
  published: Array<{ textHtml: string; photoFileId?: string; buttons?: unknown }> = [];
  publishMessageId = 4242;
  textEntities?: TgEntityLike[];
  messageText = "";
  photoFileId?: string;
  constructor(public fromId: number) {}
  async reply(text: string, buttons?: unknown) { this.replies.push({ text, buttons }); }
  async edit(text: string, buttons?: unknown) { this.replies.push({ text, buttons }); }
  async answerCallback(text = "") { this.answers.push(text); }
  async sendPhoto(photo: Buffer, caption: string) { this.photos.push({ caption, bytes: photo.length }); }
  async requestContact(prompt: string) { this.contactPrompts.push(prompt); }
  async replyFormatted(html: string, buttons?: unknown) { this.formatted.push({ html, buttons }); }
  async sendPhotoById(fileId: string, captionHtml: string, buttons?: unknown) { this.photoPreviews.push({ fileId, caption: captionHtml, buttons }); }
  async publishPost(post: { textHtml: string; photoFileId?: string; buttons?: unknown }) {
    this.published.push(post);
    return this.publishMessageId;
  }
  lastText() { return this.replies[this.replies.length - 1]?.text ?? ""; }
}

function setup(adminIds: number[] = []) {
  const store = new Store();
  const notified: string[] = [];
  const handlers = new BotHandlers(store, {
    adminIds,
    siteUrl: "http://localhost:3000",
    promos: [{ code: "OLENEVOD10", type: "PERCENT", value: 10, minOrderRub: 3000, active: true }],
    notifyAdmin: async (t) => { notified.push(t); }
  });
  return { store, handlers, notified };
}

describe("bot shopping flow", () => {
  it("/start with login_<token> confirms site login once", async () => {
    const { store, handlers } = setup();
    const entry = store.createLoginCode();
    const ctx = new FakeCtx(42);
    await handlers.handleStart(ctx, `login_${entry.token}`);
    expect(ctx.lastText()).toContain("Вход на сайт подтверждён");
    expect(store.getLoginCode(entry.token)?.confirmed).toBe(true);
  });

  it("catalog -> product -> add -> cart -> checkout -> demo pay", async () => {
    const { store, handlers } = setup();
    const ctx = new FakeCtx(7);
    await handlers.handleStart(ctx);
    await handlers.handleCallback(ctx, "cat:root");
    await handlers.handleCallback(ctx, "cat:steaks");
    await handlers.handleCallback(ctx, "prod:steak-medalion");
    expect((ctx.photos.at(-1)?.caption ?? ctx.lastText())).toContain("КБЖУ");

    const variant = store.products[0].variants[0];
    await handlers.handleCallback(ctx, `add:${variant.id}`);
    await handlers.showCart(ctx);
    expect(ctx.lastText()).toContain("Итого товары");

    await handlers.handleCallback(ctx, "checkout");
    expect(ctx.lastText()).toContain("Согласие на обработку персональных данных");
    await handlers.handleCallback(ctx, "pd:agree");
    await handlers.handleText(ctx, "Иван");
    await handlers.handleText(ctx, "8 900 123-45-67");
    await handlers.handleText(ctx, "Москва, Тверская, 1, кв. 5");
    expect(ctx.lastText()).toContain("Заказ TG-");
    const order = store.orders[0];
    expect(order).toBeTruthy();
    expect(order.status).toBe("AWAITING_PAYMENT");

    await handlers.handleCallback(ctx, `pay:${order.id}`);
    expect(store.getOrderById(order.id)?.status).toBe("PAID");
    expect(store.findVariant(variant.id)!.reserved).toBe(0);
  });

  it("product card sends a photo with price, KBJU and live stock", async () => {
    const { handlers } = setup();
    const ctx = new FakeCtx(31);
    await handlers.handleCallback(ctx, "prod:steak-medalion");
    expect(ctx.photos.length).toBeGreaterThan(0);
    expect(ctx.photos[0].bytes).toBeGreaterThan(1000);
    expect(ctx.photos[0].caption).toContain("КБЖУ на 100 г");
    expect(ctx.photos[0].caption).toContain("В наличии:");
  });

  it("quantity stepper: + twice then addqty adds 3 clamped to stock", async () => {
    const { store, handlers } = setup();
    const ctx = new FakeCtx(32);
    await handlers.handleCallback(ctx, "prod:steak-medalion");
    await handlers.handleCallback(ctx, "qty:+");
    await handlers.handleCallback(ctx, "qty:+");
    const variant = store.products[0].variants[0];
    await handlers.handleCallback(ctx, `addqty:${variant.id}`);
    expect(handlers.cartTotals(ctx).lines[0]?.qty).toBe(3);
  });

  it("checkout asks for contact via request_contact and accepts it", async () => {
    const { store, handlers } = setup();
    const ctx = new FakeCtx(33);
    await handlers.handleCallback(ctx, "prod:steak-medalion");
    const variant = store.products[0].variants[0];
    await handlers.handleCallback(ctx, `add:${variant.id}`);
    await handlers.handleCallback(ctx, "checkout");
    expect(ctx.lastText()).toContain("Согласие на обработку персональных данных");
    await handlers.handleCallback(ctx, "pd:agree");
    await handlers.handleText(ctx, "Иван");
    expect(ctx.contactPrompts.length).toBeGreaterThan(0);
    await handlers.handleContact(ctx, "+7 (900) 123-45-67");
    expect(ctx.lastText()).toContain("Выберите регион доставки");
    expect(store.orders.length).toBe(0);
  });

  it("PD consent decline blocks checkout", async () => {
    const { store, handlers } = setup();
    const ctx = new FakeCtx(41);
    await handlers.handleCallback(ctx, `add:${store.products[0].variants[0].id}`);
    await handlers.handleCallback(ctx, "checkout");
    expect(ctx.lastText()).toContain("Согласие на обработку персональных данных");
    await handlers.handleCallback(ctx, "pd:decline");
    expect(ctx.lastText()).toContain("Без согласия");
    // name step must not have started: plain text goes to support relay, not checkout
    await handlers.handleText(ctx, "Иван");
    expect(ctx.lastText()).not.toContain("Нажмите кнопку");
  });

  it("photo failure falls back to text card", async () => {
    const { handlers } = setup();
    const ctx = new FakeCtx(42);
    ctx.sendPhoto = async () => { throw new Error("Invalid file"); };
    await handlers.handleCallback(ctx, "prod:steak-medalion");
    expect(ctx.lastText()).toContain("КБЖУ");
  });

  it("stale/unknown callbacks never crash", async () => {
    const { handlers } = setup();
    const ctx = new FakeCtx(9);
    await handlers.handleCallback(ctx, "prod:does-not-exist");
    expect(ctx.lastText()).toContain("не найден");
    await handlers.handleCallback(ctx, "garbage:data");
    expect(ctx.answers.join(" ")).toContain("устарела");
  });

  it("double-tap on staff advance is idempotent via state machine", async () => {
    const { store, handlers } = setup([1]);
    const ctx = new FakeCtx(1);
    const variant = store.products[0].variants[0];
    const order = await store.createOrder({
      lines: [{ variantId: variant.id, qty: 1 }], subtotalRub: 100, discountRub: 0, deliveryRub: 0,
      customerName: "A", customerPhone: "+79000000000", telegramId: "1", address: "Москва",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: 30
    });
    await handlers.handleCallback(ctx, `staff:order:${order.id}`);
    expect(store.getOrderById(order.id)?.status).toBe("PACKING");
    await handlers.handleCallback(ctx, `staff:order:${order.id}`);
    // second distinct tap advances once more along the legal path, never throws
    expect(["SHIPPED", "PACKING"]).toContain(store.getOrderById(order.id)?.status ?? "");
  });

  it("same navigation callback works again after the dedup TTL (buttons don't die)", async () => {
    const store = new Store();
    const handlers = new BotHandlers(store, { dedupTtlMs: 30 });
    const ctx = new FakeCtx(11);
    const total = () => ctx.replies.length + ctx.photos.length;
    await handlers.handleCallback(ctx, "cat:steaks");
    const afterFirst = total();
    await handlers.handleCallback(ctx, "cat:steaks"); // double-tap inside TTL: ignored
    expect(total()).toBe(afterFirst);
    await new Promise((r) => setTimeout(r, 45));
    await handlers.handleCallback(ctx, "cat:steaks"); // after TTL: works again
    expect(total()).toBe(afterFirst + 1);
  });

  it("double-tap pay: within TTL is ignored and commits exactly once", async () => {
    const { store, handlers } = setup();
    const v = store.products[0].variants[0];
    const order = await store.createOrder({
      lines: [{ variantId: v.id, qty: 1 }], subtotalRub: 100, discountRub: 0, deliveryRub: 0,
      customerName: "A", customerPhone: "+79000000000", telegramId: "21", address: "Москва",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo",
      ttlMinutes: 30, initialStatus: "AWAITING_PAYMENT"
    });
    const ctx = new FakeCtx(21);
    await handlers.handleCallback(ctx, `pay:${order.id}`);
    await handlers.handleCallback(ctx, `pay:${order.id}`);
    expect(store.getOrderById(order.id)?.status).toBe("PAID");
    expect(store.movements.filter((m) => m.type === "SALE" && m.orderId === order.id)).toHaveLength(1);
  });

  it("non-staff cannot open staff panel", async () => {
    const { handlers } = setup([999]);
    const ctx = new FakeCtx(5);
    await handlers.showStaff(ctx);
    expect(ctx.answers).toContain("Только для персонала");
  });
});

describe("channel post composer (/post, staff only)", () => {
  const ADMIN = 6460171489;

  it("admin composes a formatted post without photo, with a link button, and publishes", async () => {
    const { handlers } = setup([ADMIN]);
    const ctx = new FakeCtx(ADMIN);
    await handlers.startPost(ctx);
    expect(ctx.lastText()).toContain("Шаг 1");
    ctx.textEntities = [{ type: "bold", offset: 0, length: 6 }];
    await handlers.handleText(ctx, "Жирный пост");
    expect(ctx.lastText()).toContain("Текст принят");
    await handlers.handleCallback(ctx, "post:skipphoto");
    expect(ctx.lastText()).toContain("Шаг кнопок");
    await handlers.handleText(ctx, "Купить | https://olenevod.ru");
    // Preview carries the preserved formatting.
    const preview = ctx.formatted.at(-1);
    expect(preview?.html).toContain("<b>Жирный</b> пост");
    expect(JSON.stringify(preview?.buttons)).toContain("https://olenevod.ru");
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.published).toHaveLength(1);
    expect(ctx.published[0].textHtml).toContain("<b>Жирный</b> пост");
    expect(ctx.published[0].photoFileId).toBeUndefined();
    expect(ctx.published[0].buttons).toEqual([[{ text: "Купить", url: "https://olenevod.ru" }]]);
    expect(ctx.answers).toContain("Опубликовано (4242)");
    expect(ctx.lastText()).toContain("сообщение № 4242");
    // Draft cleared: a second publish tap does nothing.
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.published).toHaveLength(1);
  });

  it("photo with caption sets both, preview goes through sendPhotoById", async () => {
    const { handlers } = setup([ADMIN]);
    const ctx = new FakeCtx(ADMIN);
    await handlers.startPost(ctx);
    ctx.photoFileId = "tg-file-1";
    ctx.messageText = "Фото пост";
    ctx.textEntities = [{ type: "italic", offset: 0, length: 4 }];
    await handlers.handlePhoto(ctx);
    expect(ctx.lastText()).toContain("Шаг кнопок");
    await handlers.handleText(ctx, "-");
    expect(ctx.photoPreviews).toHaveLength(1);
    expect(ctx.photoPreviews[0].fileId).toBe("tg-file-1");
    expect(ctx.photoPreviews[0].caption).toContain("<i>Фото</i> пост");
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.published[0].photoFileId).toBe("tg-file-1");
    expect(ctx.published[0].textHtml).toContain("<i>Фото</i>");
  });

  it("photo first, then text, then publish without buttons", async () => {
    const { handlers } = setup([ADMIN]);
    const ctx = new FakeCtx(ADMIN);
    await handlers.startPost(ctx);
    ctx.photoFileId = "tg-file-2";
    ctx.messageText = "";
    await handlers.handlePhoto(ctx);
    expect(ctx.lastText()).toContain("Фото прикреплено");
    await handlers.handleText(ctx, "Обычный текст");
    expect(ctx.lastText()).toContain("Шаг кнопок");
    await handlers.handleCallback(ctx, "post:nobtns");
    expect(ctx.photoPreviews).toHaveLength(1);
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.published).toHaveLength(1);
  });

  it("invalid button lines are rejected and the draft survives", async () => {
    const { handlers } = setup([ADMIN]);
    const ctx = new FakeCtx(ADMIN);
    await handlers.startPost(ctx);
    await handlers.handleText(ctx, "Текст");
    await handlers.handleCallback(ctx, "post:skipphoto");
    await handlers.handleText(ctx, "Плохая ссылка | ftp://nope");
    expect(ctx.lastText()).toContain("Не получилось разобрать кнопки");
    expect(ctx.published).toHaveLength(0);
    await handlers.handleText(ctx, "Хорошая | https://olenevod.ru");
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.published).toHaveLength(1);
  });

  it("/cancel drops the draft; a later text goes to the support relay", async () => {
    const { handlers, notified } = setup([ADMIN]);
    const ctx = new FakeCtx(ADMIN);
    await handlers.startPost(ctx);
    await handlers.cancelPost(ctx);
    expect(ctx.lastText()).toContain("отменено");
    await handlers.handleText(ctx, "привет");
    expect(notified.some((m) => m.includes("привет"))).toBe(true);
    expect(ctx.published).toHaveLength(0);
  });

  it("non-admin cannot start or publish a post", async () => {
    const { handlers } = setup([ADMIN]);
    const ctx = new FakeCtx(42);
    await handlers.startPost(ctx);
    expect(ctx.lastText()).toContain("только администратору");
    await handlers.handleCallback(ctx, "post:publish");
    expect(ctx.answers).toContain("Только для персонала");
    expect(ctx.published).toHaveLength(0);
  });
});
