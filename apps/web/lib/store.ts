import {
  createSeededStore, hashPassword, randomToken,
  CATEGORIES, DELIVERY_ZONES, FAQ_ITEMS, LEGAL_PAGES, PROMO_CODES, REVIEWS,
  DEFAULT_SETTINGS,
  type Settings, type Store
} from "@venison/core";

export interface AdminUser { email: string; name: string; role: "OWNER" | "MANAGER"; passwordHash: string; }
export interface Session { token: string; email: string; role: "OWNER" | "MANAGER"; createdAt: number; }
export interface AuditEntry { id: string; actor: string; action: string; meta?: string; createdAt: string; }

interface ServerState {
  store: Store;
  settings: Settings;
  admins: AdminUser[];
  sessions: Map<string, Session>;
  audit: AuditEntry[];
  loginAttempts: Map<string, number[]>;
  checkoutAttempts: Map<string, number[]>;
  promoAttempts: Map<string, number[]>;
  waitlistAttempts: Map<string, number[]>;
  webhookAttempts: Map<string, number[]>;
  demoPayAttempts: Map<string, number[]>;
  loginCodesPhone: Map<string, string>;
  customerAddresses: Map<string, string[]>;
}

declare global {
  var __venisonState: ServerState | undefined;
}

function seedState(): ServerState {
  const ownerEmail = process.env.ADMIN_EMAIL ?? "owner@olenevod.local";
  const ownerPassword = process.env.ADMIN_PASSWORD ?? "change-me-please-123";
  return {
    store: createSeededStore(),
    settings: {
      ...DEFAULT_SETTINGS,
      // RESERVATION_TTL_MINUTES env seeds the default; /admin can override later.
      reservationTtlMinutes: (() => {
        const fromEnv = Number(process.env.RESERVATION_TTL_MINUTES ?? "");
        return Number.isFinite(fromEnv) && fromEnv > 0 ? Math.trunc(fromEnv) : DEFAULT_SETTINGS.reservationTtlMinutes;
      })(),
      // PAYMENT_MODE / YOOKASSA_* seed the runtime payment settings; /admin can override without redeploy.
      paymentMode: process.env.PAYMENT_MODE === "yookassa" ? "yookassa" : DEFAULT_SETTINGS.paymentMode,
      yookassaShopId: process.env.YOOKASSA_SHOP_ID ?? DEFAULT_SETTINGS.yookassaShopId,
      yookassaSecretKey: process.env.YOOKASSA_SECRET_KEY ?? DEFAULT_SETTINGS.yookassaSecretKey
    },
    admins: [
      { email: ownerEmail, name: "Владелец", role: "OWNER", passwordHash: hashPassword(ownerPassword) },
      { email: "manager@olenevod.local", name: "Менеджер", role: "MANAGER", passwordHash: hashPassword("manager-change-me-123") }
    ],
    sessions: new Map(),
    audit: [],
    loginAttempts: new Map(),
    checkoutAttempts: new Map(),
    promoAttempts: new Map(),
    waitlistAttempts: new Map(),
    webhookAttempts: new Map(),
    demoPayAttempts: new Map(),
    loginCodesPhone: new Map(),
    customerAddresses: new Map()
  };
}

export function getState(): ServerState {
  if (!globalThis.__venisonState) globalThis.__venisonState = seedState();
  return globalThis.__venisonState;
}

export function getStore(): Store { return getState().store; }
export function getSettings(): Settings { return getState().settings; }

export function addAudit(actor: string, action: string, meta?: string): void {
  getState().audit.unshift({
    id: randomToken(8), actor, action, meta, createdAt: new Date().toISOString()
  });
}

export function isUsingDefaultCredentials(): boolean {
  const email = process.env.ADMIN_EMAIL ?? "owner@olenevod.local";
  const pass = process.env.ADMIN_PASSWORD ?? "change-me-please-123";
  return email === "owner@olenevod.local" || pass === "change-me-please-123";
}

/** Simple fixed-window rate limit. Returns false when limit exceeded. */
export function rateAllow(map: Map<string, number[]>, key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (map.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { map.set(key, arr); return false; }
  arr.push(now);
  map.set(key, arr);
  return true;
}

export { CATEGORIES, DELIVERY_ZONES, FAQ_ITEMS, LEGAL_PAGES, PROMO_CODES, REVIEWS };
