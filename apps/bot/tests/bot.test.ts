import { describe, expect, it } from "vitest";
import { Store } from "@venison/core";
import { BotHandlers, type BotContextLike } from "../src/handlers.js";

class FakeCtx implements BotContextLike {
  replies: Array<{ text: string; buttons?: unknown }> = [];
  answers: string[] = [];
  constructor(public fromId: number) {}
  async reply(text: string, buttons?: unknown) { this.replies.push({ text, buttons }); }
  async edit(text: string, buttons?: unknown) { this.replies.push({ text, buttons }); }
  async answerCallback(text = "") { this.answers.push(text); }
  lastText() { return this.replies[this.replies.length - 1]?.text ?? ""; }
}

function setup(adminIds: number[] = []) {
  const store = new Store();
  const notified: string[] = [];
  const handlers = new BotHandlers(store, {
    adminIds,
    siteUrl: "http://localhost:3000",
    promos: [{ code: "TAIGA10", type: "PERCENT", value: 10, minOrderRub: 3000, active: true }],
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
    expect(ctx.lastText()).toContain("КБЖУ");

    const variant = store.products[0].variants[0];
    await handlers.handleCallback(ctx, `add:${variant.id}`);
    await handlers.showCart(ctx);
    expect(ctx.lastText()).toContain("Итого товары");

    await handlers.handleCallback(ctx, "checkout");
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
    await handlers.handleCallback(ctx, "cat:steaks");
    const afterFirst = ctx.replies.length;
    await handlers.handleCallback(ctx, "cat:steaks"); // double-tap inside TTL: ignored
    expect(ctx.replies.length).toBe(afterFirst);
    await new Promise((r) => setTimeout(r, 45));
    await handlers.handleCallback(ctx, "cat:steaks"); // after TTL: works again
    expect(ctx.replies.length).toBe(afterFirst + 1);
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
