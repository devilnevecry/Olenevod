import { describe, expect, it } from "vitest";
import { Store } from "../src/store.js";
import { PRODUCTS } from "../src/seed-data.js";

function customStore(onHand = 10) {
  const products = PRODUCTS.slice(0, 1).map((p) => structuredClone(p));
  products[0].variants = [{ ...products[0].variants[0], onHand, reserved: 0 }];
  return new Store(products);
}

describe("atomic stock reservation (50 parallel checkouts for 10 units)", () => {
  it("allows exactly 10 successes, never oversells, stock never negative", async () => {
    const store = customStore(10);
    const variantId = store.products[0].variants[0].id;
    const attempts = Array.from({ length: 50 }, (_, i) =>
      store.createOrder({
        lines: [{ variantId, qty: 1 }],
        subtotalRub: 100, discountRub: 0, deliveryRub: 0,
        customerName: `Buyer ${i}`, customerPhone: "+79000000000",
        address: "Москва", deliveryZoneId: "moscow",
        deliveryProvider: "zones", paymentProvider: "demo",
        ttlMinutes: 30
      }).then(() => "ok" as const, () => "fail" as const)
    );
    const results = await Promise.all(attempts);
    expect(results.filter((r) => r === "ok").length).toBe(10);
    expect(results.filter((r) => r === "fail").length).toBe(40);
    const v = store.findVariant(variantId)!;
    expect(v.onHand).toBe(10);
    expect(v.reserved).toBe(10);
    expect(v.onHand - v.reserved).toBe(0);
    expect(store.orders).toHaveLength(10);
    const reserves = store.movements.filter((m) => m.type === "RESERVE");
    expect(reserves).toHaveLength(10);
  });

  it("rolls back all lines when one line lacks stock", async () => {
    const store = customStore(1);
    const a = store.products[0].variants[0].id;
    await expect(
      store.createOrder({
        lines: [{ variantId: a, qty: 1 }, { variantId: a, qty: 5 }],
        subtotalRub: 100, discountRub: 0, deliveryRub: 0,
        customerName: "X", customerPhone: "+79000000000", address: "Москва",
        deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: 30
      })
    ).rejects.toThrow(/Недостаточно/);
    expect(store.findVariant(a)!.reserved).toBe(0);
    expect(store.orders).toHaveLength(0);
  });

  it("commit converts reservation to sale; release frees stock; expiry releases", async () => {
    const store = customStore(5);
    const a = store.products[0].variants[0].id;
    const o1 = await store.createOrder({
      lines: [{ variantId: a, qty: 2 }], subtotalRub: 200, discountRub: 0, deliveryRub: 0,
      customerName: "A", customerPhone: "+79000000000", address: "Москва",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: 30
    });
    store.commitOrder(o1.id);
    expect(store.findVariant(a)).toMatchObject({ onHand: 3, reserved: 0 });
    expect(store.movements.some((m) => m.type === "SALE")).toBe(true);

    const o2 = await store.createOrder({
      lines: [{ variantId: a, qty: 1 }], subtotalRub: 100, discountRub: 0, deliveryRub: 0,
      customerName: "B", customerPhone: "+79000000000", address: "Москва",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: -1
    });
    const expired = store.expireReservations(new Date());
    expect(expired).toContain(o2.id);
    expect(store.findVariant(a)!.reserved).toBe(0);
    expect(store.getOrderById(o2.id)?.status).toBe("CANCELLED");
  });
});
