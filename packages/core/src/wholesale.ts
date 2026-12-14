export interface WholesaleConfig {
  minKg: number;
  tier1Percent: number;
  tier2Percent: number;
  tier3Percent: number;
}

export const DEFAULT_WHOLESALE_CONFIG: WholesaleConfig = {
  minKg: 15,
  tier1Percent: 12,
  tier2Percent: 18,
  tier3Percent: 25
};

export interface WholesaleTier {
  tier: 0 | 1 | 2 | 3;
  discountPercent: number;
  label: string;
  individualContract: boolean;
}

export function wholesaleTierForWeight(weightKg: number, cfg: WholesaleConfig = DEFAULT_WHOLESALE_CONFIG): WholesaleTier {
  if (!Number.isFinite(weightKg) || weightKg < cfg.minKg) {
    return { tier: 0, discountPercent: 0, label: "Розница", individualContract: false };
  }
  if (weightKg < 50) {
    return { tier: 1, discountPercent: cfg.tier1Percent, label: `Опт 1: ${cfg.minKg}–49 кг`, individualContract: false };
  }
  if (weightKg < 150) {
    return { tier: 2, discountPercent: cfg.tier2Percent, label: "Опт 2: 50–149 кг", individualContract: false };
  }
  return { tier: 3, discountPercent: cfg.tier3Percent, label: "Опт 3: 150+ кг", individualContract: true };
}

export function wholesalePriceRub(retailRub: number, totalWeightKg: number, cfg: WholesaleConfig = DEFAULT_WHOLESALE_CONFIG): number {
  const { discountPercent } = wholesaleTierForWeight(totalWeightKg, cfg);
  return Math.round(retailRub * (1 - discountPercent / 100));
}

/** INN (tax ID) validation: 10 digits (organizations, key checksum) or 12 digits (individuals). */
export function validateInn(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    const weights = [2, 4, 10, 3, 5, 9, 4, 6, 8];
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * weights[i];
    return sum % 11 % 10 === Number(digits[9]);
  }
  if (digits.length === 12) {
    const w1 = [7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const w2 = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const check = (weights: number[], lastIndex: number) => {
      let sum = 0;
      for (let i = 0; i < weights.length; i++) sum += Number(digits[i]) * weights[i];
      return sum % 11 % 10 === Number(digits[lastIndex]);
    };
    return check(w1, 10) && check(w2, 11);
  }
  return false;
}

export function normalizeInn(raw: string): string {
  return raw.replace(/\D/g, "");
}
