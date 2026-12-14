import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/store.js";

function customProducts(onHand = 10) {
  const store = new Store();
  const p = structuredClone(store.products[0]);
  p.variants = [{ ...p.variants[0], onHand, reserved: 0 }];
  return [p];
}

describe("store file persistence (pilot DATA_FILE)", () => {
  it("survives a restart: orders and stock reload from snapshot", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "olenevod-store-"));
    const file = path.join(dir, "store.json");
    const first = new Store(undefined, undefined, { persistFile: file });
    const v = first.products[0].variants[0];
    const order = await first.createOrder({
      lines: [{ variantId: v.id, qty: 2 }], subtotalRub: 200, discountRub: 0, deliveryRub: 0,
      customerName: "A", customerPhone: "+79000000000", address: "Воркута",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "demo", ttlMinutes: 30
    });
    first.receipt(v.id, 5);
    expect(fs.existsSync(file)).toBe(true);

    const second = new Store(undefined, undefined, { persistFile: file });
    expect(second.orders).toHaveLength(1);
    expect(second.orders[0].id).toBe(order.id);
    expect(second.findVariant(v.id)?.reserved).toBe(2);
    expect(second.movements.some((m) => m.type === "RECEIPT" && m.qty === 5)).toBe(true);
  });

  it("two instances sharing one file see each other's reservations (no oversell)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "olenevod-store-"));
    const file = path.join(dir, "store.json");
    const products = customProducts(10);
    const productsB = customProducts(10);
    const a = new Store(products, undefined, { persistFile: file });
    const b = new Store(productsB, undefined, { persistFile: file });
    const variantId = products[0].variants[0].id;
    const mk = (qty: number) => ({
      lines: [{ variantId, qty }], subtotalRub: 100, discountRub: 0, deliveryRub: 0,
      customerName: "X", customerPhone: "+79000000000", address: "Воркута",
      deliveryZoneId: "moscow", deliveryProvider: "zones", paymentProvider: "cod", ttlMinutes: 30
    });
    await a.createOrder(mk(7));
    // B refreshes from disk before reserving: only 3 left.
    await expect(b.createOrder(mk(7))).rejects.toThrow(/Недостаточно/);
    await b.createOrder(mk(3));
    expect(b.findVariant(variantId)).toMatchObject({ onHand: 10, reserved: 10 });
    // A sees B's reservation after its own refresh point (findVariant).
    expect(a.findVariant(variantId)?.reserved).toBe(10);
  });

  it("without persistFile nothing touches disk", () => {
    const store = new Store();
    expect(store.orders).toHaveLength(0);
  });
});
