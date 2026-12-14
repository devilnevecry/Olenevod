import { describe, expect, it } from "vitest";
import { normalizePhone, validatePromo, deliveryPrice } from "../src/pricing.js";
import { PROMO_CODES, DELIVERY_ZONES } from "../src/seed-data.js";
import { canTransition, assertTransition } from "../src/state-machine.js";
import { parseStockCsv, stockToCsv } from "../src/csv.js";
import { hashPassword, verifyPassword, RateLimiter } from "../src/auth.js";

describe("phone +7 validation", () => {
  it("normalises 8..., 7..., +7... and 10-digit numbers", () => {
    expect(normalizePhone("8 (900) 123-45-67")).toBe("+79001234567");
    expect(normalizePhone("+7 900 123 45 67")).toBe("+79001234567");
    expect(normalizePhone("9001234567")).toBe("+79001234567");
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("+1 555 000 0000")).toBeNull();
  });
});

describe("promo codes", () => {
  it("percent, fixed, freeship, min order, expired", () => {
    expect(validatePromo("OLENEVOD10", PROMO_CODES, 4000).discountRub).toBe(400);
    expect(validatePromo("OLENEVOD10", PROMO_CODES, 1000).ok).toBe(false);
    expect(validatePromo("FIRST500", PROMO_CODES, 6000).discountRub).toBe(500);
    expect(validatePromo("FREESHIP", PROMO_CODES, 8000).freeShipping).toBe(true);
    expect(validatePromo("OLD20", PROMO_CODES, 10000).ok).toBe(false);
    expect(validatePromo("NOPE", PROMO_CODES, 10000).ok).toBe(false);
  });
});

describe("delivery price", () => {
  it("free above zone threshold, freeship promo, pickup free", () => {
    const moscow = DELIVERY_ZONES.find((z) => z.id === "moscow")!;
    expect(deliveryPrice(moscow, 3000, 7000, false)).toBe(590);
    expect(deliveryPrice(moscow, 7000, 7000, false)).toBe(0);
    expect(deliveryPrice(moscow, 3000, 7000, true)).toBe(0);
  });
});

describe("order state machine", () => {
  it("allows happy path, rejects illegal jumps", () => {
    expect(canTransition("NEW", "PAID")).toBe(true);
    expect(canTransition("PAID", "PACKING")).toBe(true);
    expect(canTransition("PACKING", "SHIPPED")).toBe(true);
    expect(canTransition("NEW", "DELIVERED")).toBe(false);
    expect(canTransition("DELIVERED", "NEW")).toBe(false);
    expect(() => assertTransition("CANCELLED", "PAID")).toThrow(/Invalid/);
  });
});

describe("csv stock import/export", () => {
  it("round-trips and rejects bad header", () => {
    const csv = stockToCsv([{ sku: "OL-1", onHand: 5, reserved: 1, available: 4 }]);
    expect(parseStockCsv(csv)).toEqual([{ sku: "OL-1", onHand: 5 }]);
    expect(() => parseStockCsv("a,b\n1,2")).toThrow(/sku/);
  });
});

describe("auth helpers + rate limiter", () => {
  it("scrypt hash verifies", () => {
    const h = hashPassword("secret-123");
    expect(verifyPassword("secret-123", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
  });
  it("rate limiter blocks after max attempts in window", () => {
    const rl = new RateLimiter(3, 60000);
    expect([rl.allow("k", 0), rl.allow("k", 1), rl.allow("k", 2)]).toEqual([true, true, true]);
    expect(rl.allow("k", 3)).toBe(false);
    expect(rl.allow("k", 70000)).toBe(true);
  });
});
