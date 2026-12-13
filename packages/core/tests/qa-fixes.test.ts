import { describe, expect, it } from "vitest";
import { Store } from "../src/store.js";
import { fetchYooKassaPayment } from "../src/providers.js";

describe("login code TTL (P1-6)", () => {
  it("fresh code confirms; expired code does not", () => {
    const store = new Store();
    const fresh = store.createLoginCode(10);
    expect(store.confirmLoginCodeByToken(fresh.token, "tg1")?.confirmed).toBe(true);

    const expired = store.createLoginCode(-1);
    expect(store.confirmLoginCodeByToken(expired.token, "tg2")).toBeUndefined();
    expect(store.confirmLoginCodeByCode(expired.code, "tg2")).toBeUndefined();
  });

  it("confirmed code cannot be reused", () => {
    const store = new Store();
    const entry = store.createLoginCode(10);
    expect(store.confirmLoginCodeByToken(entry.token)).toBeTruthy();
    expect(store.confirmLoginCodeByToken(entry.token)).toBeUndefined();
  });
});

describe("YooKassa payment verification (P1-4)", () => {
  const env = { YOOKASSA_SHOP_ID: "123", YOOKASSA_SECRET_KEY: "secret" };
  const fakeFetch = (body: unknown, ok = true): typeof fetch =>
    (async () => new Response(JSON.stringify(body), { status: ok ? 200 : 404 })) as typeof fetch;

  it("parses a succeeded payment with amount and order id", async () => {
    const info = await fetchYooKassaPayment(env, "pay_1", fakeFetch({
      id: "pay_1", status: "succeeded",
      amount: { value: "1880.00", currency: "RUB" },
      metadata: { orderId: "order-9" }
    }));
    expect(info).toEqual({ id: "pay_1", status: "succeeded", amountRub: 1880, currency: "RUB", orderId: "order-9" });
  });

  it("returns null without keys or on upstream error (caller must not trust the webhook)", async () => {
    expect(await fetchYooKassaPayment({}, "pay_1", fakeFetch({}))).toBeNull();
    expect(await fetchYooKassaPayment(env, "pay_1", fakeFetch({}, false))).toBeNull();
    expect(await fetchYooKassaPayment(env, "pay_1", (async () => { throw new Error("network"); }) as typeof fetch)).toBeNull();
  });
});
