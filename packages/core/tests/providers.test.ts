import { describe, expect, it } from "vitest";
import {
  CdekDeliveryProvider, DemoPaymentProvider, YooKassaPaymentProvider,
  ZonesDeliveryProvider, deliveryProviderByName, paymentProviderByName, suggestAddress
} from "../src/providers.js";
import { DELIVERY_ZONES } from "../src/seed-data.js";

const moscow = DELIVERY_ZONES.find((z) => z.id === "moscow")!;

describe("delivery providers (demo fallback without keys)", () => {
  it("zones quotes price and free shipping", async () => {
    const p = new ZonesDeliveryProvider();
    expect((await p.quote({ zone: moscow, toCity: "Москва", weightGrams: 1000, subtotalRub: 1000 })).priceRub).toBe(590);
    expect((await p.quote({ zone: moscow, toCity: "Москва", weightGrams: 1000, subtotalRub: 9000 })).priceRub).toBe(0);
  });
  it("cdek without env falls back to zones", async () => {
    const p = new CdekDeliveryProvider({});
    const q = await p.quote({ zone: moscow, toCity: "Москва", weightGrams: 1000, subtotalRub: 1000 });
    expect(q.provider).toBe("zones");
    expect(q.priceRub).toBe(590);
  });
  it("factory resolves pickup/cdek/zones", () => {
    expect(deliveryProviderByName("pickup", {}).name).toBe("pickup");
    expect(deliveryProviderByName("cdek", {}).name).toBe("cdek");
    expect(deliveryProviderByName("unknown", {}).name).toBe("zones");
  });
});

describe("payment providers (demo fallback without keys)", () => {
  it("demo/cod/invoice create pending payments", async () => {
    const demo = await new DemoPaymentProvider().createPayment({ orderId: "o1", amountRub: 100, description: "x", idempotenceKey: "k1" });
    expect(demo.provider).toBe("demo");
    expect(paymentProviderByName("cod", {}).name).toBe("cod");
    expect(paymentProviderByName("invoice", {}).name).toBe("invoice");
  });
  it("yookassa without keys falls back to demo", async () => {
    const r = await new YooKassaPaymentProvider({}).createPayment({ orderId: "o1", amountRub: 100, description: "x", idempotenceKey: "k2" });
    expect(r.provider).toBe("demo");
  });
});

describe("dadata suggest without key returns demo empty result", () => {
  it("no key -> []", async () => {
    expect(await suggestAddress("Москва, Тверская", {})).toEqual([]);
  });
});
