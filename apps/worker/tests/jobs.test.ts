import { describe, expect, it } from "vitest";
import { Store } from "@venison/core";
import { backInStockJob, createWorkerJobs, expireReservationsJob, lowStockJob } from "../src/jobs.js";

describe("worker jobs", () => {
  it("expires unpaid reservations and frees stock", async () => {
    const store = new Store();
    const v = store.products[0].variants[0];
    const order = await store.createOrder({
      lines: [{ variantId: v.id, qty: 2 }], subtotalRub: 200, discountRub: 0, deliveryRub: 0,
      customerName: "A", customerPhone: "+79000000000", address: "Москва",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: -1
    });
    const expired = expireReservationsJob(store);
    expect(expired).toContain(order.id);
    expect(store.findVariant(v.id)!.reserved).toBe(0);
  });

  it("low-stock alerts are deduplicated until recovery", async () => {
    const store = new Store();
    const lowVariant = store.products.find((p) => p.variants.some((v) => v.onHand - v.reserved <= 3))!.variants.find((v) => v.onHand - v.reserved <= 3)!;
    const sent: string[] = [];
    const notify = async (_chat: string, text: string) => { sent.push(text); return true; };
    const alertedSet = new Set<string>();
    const first = lowStockJob(store, notify, "admin", 3, alertedSet);
    expect(first.alerted).toContain(lowVariant.sku);
    const second = lowStockJob(store, notify, "admin", 3, alertedSet);
    expect(second.alerted).not.toContain(lowVariant.sku);
    store.receipt(lowVariant.id, 50);
    const third = lowStockJob(store, notify, "admin", 3, alertedSet);
    expect(third.recovered).toContain(lowVariant.sku);
  });

  it("back-in-stock notifies waitlist after receipt", async () => {
    const store = new Store();
    const soldOut = store.products.flatMap((p) => p.variants).find((v) => v.onHand - v.reserved === 0)!;
    store.addWaitlist(soldOut.id, "+79001112233");
    const sent: string[] = [];
    const before = backInStockJob(store, async (phone, text) => { sent.push(`${phone}:${text}`); return true; });
    expect(before).toBe(0);
    store.receipt(soldOut.id, 5);
    // receipt itself drains the waitlist in the store; job must not double-send
    const after = backInStockJob(store, async (phone) => { sent.push(phone); return true; });
    expect(after).toBe(0);
    const entry = store.waitlist.find((w) => w.variantId === soldOut.id)!;
    expect(entry.notified).toBe(true);
    void createWorkerJobs;
  });
});
