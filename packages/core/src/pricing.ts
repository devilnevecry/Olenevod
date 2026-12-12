import type { DeliveryZone, PromoCode } from "./types.js";

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) return "+7" + digits.slice(1);
  if (digits.length === 11 && digits.startsWith("7")) return "+" + digits;
  if (digits.length === 10) return "+7" + digits;
  return null;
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
