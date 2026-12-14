import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  Store as CoreStore, hashPassword, randomToken,
  CATEGORIES, DELIVERY_ZONES, FAQ_ITEMS, LEGAL_PAGES, PROMO_CODES, REVIEWS,
  DEFAULT_SETTINGS,
  type PromoCode, type Settings, type Store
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
    store: new CoreStore(undefined, undefined, { persistFile: process.env.DATA_FILE || undefined }),
    settings: {
      ...DEFAULT_SETTINGS,
      // RESERVATION_TTL_MINUTES env seeds the default; /admin can override later.
      reservationTtlMinutes: (() => {
        const fromEnv = Number(process.env.RESERVATION_TTL_MINUTES ?? "");
        return Number.isFinite(fromEnv) && fromEnv > 0 ? Math.trunc(fromEnv) : DEFAULT_SETTINGS.reservationTtlMinutes;
      })(),
      // PAYMENT_MODE / YOOKASSA_* seed the runtime payment settings; /admin can override without redeploy.
      paymentMode: process.env.PAYMENT_MODE === "yookassa" ? "yookassa" : DEFAULT_SETTINGS.paymentMode,
      localPilot: process.env.LOCAL_PILOT === "true" ? true : DEFAULT_SETTINGS.localPilot,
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

function serverStateFile(): string | undefined {
  const dataFile = process.env.DATA_FILE;
  if (!dataFile) return undefined;
  return join(dirname(dataFile), "state.json");
}

interface PersistedServerState {
  settings?: Settings;
  admins?: AdminUser[];
  audit?: AuditEntry[];
  loginCodesPhone?: Array<[string, string]>;
  customerAddresses?: Array<[string, string[]]>;
  promos?: PromoCode[];
}

function loadServerState(state: ServerState): void {
  const file = serverStateFile();
  if (!file || !existsSync(file)) return;
  try {
    const saved = JSON.parse(readFileSync(file, "utf-8")) as PersistedServerState;
    if (saved.settings) Object.assign(state.settings, saved.settings);
    if (Array.isArray(saved.admins) && saved.admins.length > 0) state.admins = saved.admins;
    if (Array.isArray(saved.audit)) state.audit = saved.audit;
    if (Array.isArray(saved.loginCodesPhone)) state.loginCodesPhone = new Map(saved.loginCodesPhone);
    if (Array.isArray(saved.customerAddresses)) state.customerAddresses = new Map(saved.customerAddresses);
    if (Array.isArray(saved.promos) && saved.promos.length > 0) {
      PROMO_CODES.length = 0;
      PROMO_CODES.push(...saved.promos);
    }
  } catch (e) {
    console.error("[store] server-state load failed:", e instanceof Error ? e.message : e);
  }
}

/** Persist settings/admins/audit/promos (pilot mode, DATA_FILE directory). */
export function saveServerState(): void {
  const file = serverStateFile();
  if (!file) return;
  try {
    const state = getState();
    const payload: PersistedServerState = {
      settings: state.settings,
      admins: state.admins,
      audit: state.audit.slice(0, 500),
      loginCodesPhone: [...state.loginCodesPhone.entries()],
      customerAddresses: [...state.customerAddresses.entries()],
      promos: PROMO_CODES
    };
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(payload));
    renameSync(tmp, file);
  } catch (e) {
    console.error("[store] server-state persist failed:", e instanceof Error ? e.message : e);
  }
}

export function getState(): ServerState {
  if (!globalThis.__venisonState) {
    const seeded = seedState();
    loadServerState(seeded);
    globalThis.__venisonState = seeded;
  }
  return globalThis.__venisonState;
}

export function getStore(): Store { return getState().store; }
export function getSettings(): Settings { return getState().settings; }

export function addAudit(actor: string, action: string, meta?: string): void {
  getState().audit.unshift({
    id: randomToken(8), actor, action, meta, createdAt: new Date().toISOString()
  });
  saveServerState();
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
