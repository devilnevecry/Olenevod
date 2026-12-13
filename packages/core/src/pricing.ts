import type { DeliveryZone, PromoCode } from "./types.js";
import { findCity, type CityInfo } from "./cities.js";

/**
 * Strict RU phone normalization to +7XXXXXXXXXX (11 digits).
 * Allowed: +7 (9XX) …, +7 (8XX) …, 8…, 7… and bare 10-digit numbers whose
 * national part starts with 8 or 9. Rejected: letters/SQL/control chars,
 * wrong length/country, national part starting with 0–7 (except 8/9 rule
 * above), and fake repeated-digit numbers (+70000000000, +79999999999, …).
 */
export function normalizePhone(raw: string): string | null {
  if (!raw || /[^0-9\s()+-]/.test(raw)) return null;
  if (/[\u0000-\u001F\u007F]/.test(raw)) return null;
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  let national: string;
  if (trimmed.startsWith("+")) {
    if (digits.length !== 11 || !digits.startsWith("7")) return null;
    national = digits.slice(1);
  } else if (digits.length === 11 && (digits.startsWith("8") || digits.startsWith("7"))) {
    national = digits.slice(1);
  } else if (digits.length === 10) {
    national = digits;
  } else {
    return null;
  }
  if (!/^[89]\d{9}$/.test(national)) return null;
  // Reject fake numbers: national part made of one repeated digit.
  if (/^(\d)\1{9}$/.test(national)) return null;
  return "+7" + national;
}

/**
 * Sanitize free-text input (names, addresses, comments, company names):
 * strip HTML tags/brackets, control characters and SQL-ish separators,
 * collapse whitespace. Rendering must still escape output, but stored data
 * never contains markup.
 */
export function sanitizeText(raw: string, maxLen = 500): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function containsMarkup(raw: string): boolean {
  return /<[^>]*>|<>/.test(raw) || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(raw);
}

export interface CartStockIssue {
  variantId: string;
  name: string;
  requested: number;
  available: number;
}

/** Pure cart/stock validation usable by web, bot and checkout pre-checks. */
export function validateCartStock(
  lines: Array<{ variantId: string; qty: number; name?: string; available: number }>,
): CartStockIssue[] {
  const issues: CartStockIssue[] = [];
  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty <= 0 || line.qty > line.available) {
      issues.push({
        variantId: line.variantId,
        name: line.name ?? line.variantId,
        requested: line.qty,
        available: Math.max(0, line.available)
      });
    }
  }
  return issues;
}

export function stockIssueMessage(issue: CartStockIssue): string {
  return `${issue.name}: запрошено ${issue.requested} шт., в наличии максимум ${issue.available} шт.`;
}

export interface ColdChainQuote {
  priceRub: number;
  free: boolean;
  etaMinDays: number;
  etaMaxDays: number;
  city?: CityInfo;
  breakdown: string;
}

/**
 * Approximate cold-chain shipping (термобокс + хладоэлементы, −18 °C):
 * box fee + distance factor by transit days + per-kg. Free above the
 * configured threshold. City-local (0 transit days, e.g. Vorkuta) is a
 * flat city courier tariff.
 */
export function calcColdChainShipping(input: {
  cityName?: string;
  city?: CityInfo;
  weightGrams: number;
  subtotalRub: number;
  freeFromRub: number;
  boxRub?: number;
  perKgRub?: number;
}): ColdChainQuote {
  const city = input.city ?? (input.cityName ? findCity(input.cityName) : undefined);
  const boxRub = input.boxRub ?? 350;
  const perKgRub = input.perKgRub ?? 90;
  const kg = Math.max(0, input.weightGrams) / 1000;
  const billableKg = Math.max(1, Math.ceil(kg));
  if (!city) {
    return {
      priceRub: 590, free: false, etaMinDays: 2, etaMaxDays: 5,
      breakdown: "Город не распознан — базовая зона доставки"
    };
  }
  const avgDays = (city.etaMinDays + city.etaMaxDays) / 2;
  let price = avgDays === 0
    ? 290
    : boxRub + Math.round(180 * avgDays) + perKgRub * billableKg;
  const free = input.freeFromRub > 0 && input.subtotalRub >= input.freeFromRub;
  if (free) price = 0;
  return {
    priceRub: Math.round(price),
    free,
    etaMinDays: city.etaMinDays,
    etaMaxDays: city.etaMaxDays,
    city,
    breakdown: free
      ? `Бесплатно от ${input.freeFromRub} ₽ · термобокс −18 °C · ${city.etaMinDays}–${city.etaMaxDays} дн.`
      : `Термобокс ${boxRub} ₽ + ${perKgRub} ₽/кг × ${billableKg} кг · ${city.etaMinDays}–${city.etaMaxDays} дн.`
  };
}

export function isValidRuPhone(raw: string): boolean {
  return normalizePhone(raw) !== null;
}

export function validatePromo(
  code: string,
  promos: PromoCode[],
  subtotalRub: number,
  now = new Date()
): { ok: boolean; reason?: string; promo?: PromoCode; discountRub: number; freeShipping: boolean } {
  const promo = promos.find((p) => p.code.toLowerCase() === code.trim().toLowerCase());
  if (!promo) return { ok: false, reason: "Промокод не найден", discountRub: 0, freeShipping: false };
  if (!promo.active) return { ok: false, reason: "Промокод неактивен", discountRub: 0, freeShipping: false };
  if (promo.expiresAt && new Date(promo.expiresAt) < now)
    return { ok: false, reason: "Срок промокода истёк", discountRub: 0, freeShipping: false };
  if (promo.minOrderRub && subtotalRub < promo.minOrderRub)
    return { ok: false, reason: `Промокод действует от ${promo.minOrderRub} ₽`, discountRub: 0, freeShipping: false };
  if (promo.type === "FREESHIP") return { ok: true, promo, discountRub: 0, freeShipping: true };
  if (promo.type === "PERCENT")
    return { ok: true, promo, discountRub: Math.round((subtotalRub * promo.value) / 100), freeShipping: false };
  return { ok: true, promo, discountRub: Math.min(promo.value, subtotalRub), freeShipping: false };
}

export function deliveryPrice(
  zone: DeliveryZone | undefined,
  subtotalAfterDiscount: number,
  settingsFreeFromRub: number,
  promoFreeShipping: boolean
): number {
  if (!zone) return 0;
  if (promoFreeShipping) return 0;
  if (subtotalAfterDiscount >= Math.min(zone.freeFromRub, settingsFreeFromRub) && zone.freeFromRub > 0) {
    // free when order reaches the zone threshold (which itself may be the settings threshold)
    if (subtotalAfterDiscount >= zone.freeFromRub) return 0;
  }
  return zone.priceRub;
}

export function formatPrice(rub: number): string {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);
}

export function etaLabel(zone: DeliveryZone | undefined): string {
  if (!zone) return "уточняйте у менеджера";
  if (zone.etaMinDays === zone.etaMaxDays) return `${zone.etaMinDays} дн.`;
  return `${zone.etaMinDays}–${zone.etaMaxDays} дн.`;
}
