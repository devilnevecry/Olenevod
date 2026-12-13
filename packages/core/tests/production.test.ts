import { describe, expect, it } from "vitest";
import { normalizePhone, sanitizeText, validateCartStock, calcColdChainShipping } from "../src/pricing.js";
import { findCity, suggestCities, suggestStreets, CITIES } from "../src/cities.js";
import { validateInn, wholesaleTierForWeight, wholesalePriceRub } from "../src/wholesale.js";
import { DEFAULT_SETTINGS, PICKUP_POINTS } from "../src/seed-data.js";

describe("strict RU phone (task 3)", () => {
  it("accepts +7 9XX / 8XX formats and normalizes to +7XXXXXXXXXX", () => {
    expect(normalizePhone("+7 (900) 123-45-67")).toBe("+79001234567");
    expect(normalizePhone("8 800 123-45-67")).toBe("+78001234567");
    expect(normalizePhone("79001234567")).toBe("+79001234567");
    expect(normalizePhone("9001234567")).toBe("+79001234567");
  });
  it("rejects fake repeated digits, bad prefixes, letters and SQL", () => {
    expect(normalizePhone("+70000000000")).toBeNull();
    expect(normalizePhone("+79999999999")).toBeNull();
    expect(normalizePhone("+71111111111")).toBeNull();
    expect(normalizePhone("+7 000 123-45-67")).toBeNull();
    expect(normalizePhone("+79001234567; DROP TABLE orders")).toBeNull();
    expect(normalizePhone("+7<script>9001234567")).toBeNull();
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("+1 555 000 0000")).toBeNull();
  });
});

describe("sanitizeText", () => {
  it("strips markup and control chars, collapses whitespace", () => {
    expect(sanitizeText("<script>alert(1)</script> Иван  \n Петров")).toBe("alert(1) Иван Петров");
    expect(sanitizeText("адрес <b>Москва</b>")).toBe("адрес Москва");
  });
});

describe("cart stock validation (task 1)", () => {
  it("flags qty above available per item", () => {
    const issues = validateCartStock([
      { variantId: "v1", qty: 2, available: 5, name: "Стейк" },
      { variantId: "v2", qty: 9, available: 2, name: "Фарш" }
    ]);
    expect(issues).toEqual([{ variantId: "v2", name: "Фарш", requested: 9, available: 2 }]);
  });
});

describe("city directory (task 3)", () => {
  it("has 150+ cities incl. Vorkuta with cold-chain ETA", () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(150);
    const v = findCity("Воркута");
    expect(v?.etaMaxDays).toBeLessThanOrEqual(1);
    expect(suggestCities("мос").map((c) => c.name)).toContain("Москва");
    expect(suggestStreets("Воркута", "олень").join(" ")).toContain("Оленьсовхозная");
  });
});

describe("cold-chain shipping calculator (task 3)", () => {
  it("Vorkuta is cheap, Moscow costs more, free above threshold", () => {
    const local = calcColdChainShipping({ cityName: "Воркута", weightGrams: 2000, subtotalRub: 1000, freeFromRub: 7000 });
    const msk = calcColdChainShipping({ cityName: "Москва", weightGrams: 2000, subtotalRub: 1000, freeFromRub: 7000 });
    expect(local.priceRub).toBeLessThan(msk.priceRub);
    expect(msk.priceRub).toBeGreaterThan(590);
    const free = calcColdChainShipping({ cityName: "Москва", weightGrams: 2000, subtotalRub: 9000, freeFromRub: 7000 });
    expect(free.priceRub).toBe(0);
    expect(free.free).toBe(true);
  });
});

describe("wholesale tiers + INN (task 4)", () => {
  it("tiers at 15 / 50 / 150 kg", () => {
    expect(wholesaleTierForWeight(10).discountPercent).toBe(0);
    expect(wholesaleTierForWeight(25).discountPercent).toBe(12);
    expect(wholesaleTierForWeight(60).discountPercent).toBe(18);
    expect(wholesaleTierForWeight(200).discountPercent).toBe(25);
    expect(wholesaleTierForWeight(200).individualContract).toBe(true);
    expect(wholesalePriceRub(1000, 25)).toBe(880);
  });
  it("validates INN checksums", () => {
    expect(validateInn("1103011461")).toBe(true); // ПСК Оленевод
    expect(validateInn("1103011462")).toBe(false);
    expect(validateInn("7707083893")).toBe(true); // ПAO Сбербанк test fixture
    expect(validateInn("123")).toBe(false);
  });
});

describe("real company seed (task 2, 6, 7)", () => {
  it("ПСК Оленевод requisites and socials", () => {
    expect(DEFAULT_SETTINGS.inn).toBe("1103011461");
    expect(DEFAULT_SETTINGS.ogrn).toBe("1021100812017");
    expect(DEFAULT_SETTINGS.kpp).toBe("110301001");
    expect(DEFAULT_SETTINGS.chairman).toContain("Пасынков");
    expect(DEFAULT_SETTINGS.socialVk).toContain("vk.com");
    expect(DEFAULT_SETTINGS.socialMax).toBe("");
    const active = PICKUP_POINTS.filter((p) => p.active);
    expect(active).toHaveLength(3);
    expect(active.every((p) => p.city === "Воркута")).toBe(true);
    expect(PICKUP_POINTS.filter((p) => !p.active).map((p) => p.city)).toEqual(["Сыктывкар", "Москва", "Санкт-Петербург"]);
  });
});
