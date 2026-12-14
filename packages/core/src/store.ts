import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type {
  HorecaLead, LoginCode, Order, OrderEvent, OrderStatus, PickupPoint, Product, StockMovement, Variant, WaitlistEntry
} from "./types.js";
import { assertTransition } from "./state-machine.js";
import { PRODUCTS, PICKUP_POINTS } from "./seed-data.js";

export interface CreateOrderLineInput { variantId: string; qty: number; }
export interface CreateOrderInput {
  lines: CreateOrderLineInput[];
  subtotalRub: number;
  discountRub: number;
  deliveryRub: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  telegramId?: string;
  address: string;
  deliveryZoneId: string;
  deliveryProvider: string;
  paymentProvider: string;
  promoCode?: string;
  comment?: string;
  marketingConsent?: boolean;
  ttlMinutes: number;
  initialStatus?: OrderStatus;
}

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T; }

/**
 * In-memory store with atomic reservation semantics.
 * The critical reservation section is fully synchronous (and additionally
 * serialised per-variant by a promise queue), mirroring the SQL contract:
 *   UPDATE product_variant SET reserved = reserved + :qty
 *   WHERE id = :id AND on_hand - reserved >= :qty
 * Production (Postgres/Prisma) uses the same conditional update inside a
 * transaction — see packages/db/src/index.ts.
 */
export interface StoreSnapshot {
  products: Product[];
  orders: Order[];
  movements: StockMovement[];
  waitlist: WaitlistEntry[];
  loginCodes: LoginCode[];
  pickupPoints: PickupPoint[];
  horecaLeads: HorecaLead[];
}

export class Store {
  products: Product[];
  orders: Order[] = [];
  movements: StockMovement[] = [];
  waitlist: WaitlistEntry[] = [];
  loginCodes: LoginCode[] = [];
  pickupPoints: PickupPoint[];
  horecaLeads: HorecaLead[] = [];
  private queues = new Map<string, Promise<unknown>>();
  private persistFile?: string;
  private loadedMtimeMs = 0;

  /**
   * Optional JSON file persistence for pilot deployments (single-process):
   * when persistFile is set, the full store snapshot is written atomically
   * (tmp + rename) after every mutation and loaded on boot, so orders and
   * stock survive web restarts without a database. Not multi-process safe:
   * bot/worker keep their own stores (see docs/DEPLOY.md).
   */
  constructor(seedProducts: Product[] = PRODUCTS, seedPickupPoints: PickupPoint[] = PICKUP_POINTS, opts?: { persistFile?: string }) {
    this.products = clone(seedProducts);
    this.pickupPoints = clone(seedPickupPoints);
    this.persistFile = opts?.persistFile;
    if (this.persistFile && existsSync(this.persistFile)) this.loadSnapshot();
  }

  private loadSnapshot(): void {
    if (!this.persistFile) return;
    try {
      const snap = JSON.parse(readFileSync(this.persistFile, "utf-8")) as Partial<StoreSnapshot>;
      if (Array.isArray(snap.products) && snap.products.length > 0) this.products = snap.products;
      if (Array.isArray(snap.orders)) this.orders = snap.orders;
      if (Array.isArray(snap.movements)) this.movements = snap.movements;
      if (Array.isArray(snap.waitlist)) this.waitlist = snap.waitlist;
      if (Array.isArray(snap.loginCodes)) this.loginCodes = snap.loginCodes;
      if (Array.isArray(snap.pickupPoints) && snap.pickupPoints.length > 0) this.pickupPoints = snap.pickupPoints;
      if (Array.isArray(snap.horecaLeads)) this.horecaLeads = snap.horecaLeads;
      this.loadedMtimeMs = statSync(this.persistFile).mtimeMs;
    } catch (e) {
      console.error("[store] persistence load failed, keeping memory state:", e instanceof Error ? e.message : e);
    }
  }

  /**
   * Multi-process pilot mode: web/bot/worker may share one DATA_FILE.
   * Reloads the snapshot when another process wrote it more recently
   * (checked via file mtime). Single-process atomicity is unchanged;
   * simultaneous cross-process writes remain last-writer-wins (documented
   * pilot limitation - full Postgres is the scale-out path).
   */
  refreshIfNewer(): void {
    if (!this.persistFile) return;
    try {
      if (!existsSync(this.persistFile)) return;
      const mtime = statSync(this.persistFile).mtimeMs;
      if (mtime > this.loadedMtimeMs) this.loadSnapshot();
    } catch { /* transient read errors must not break checkout paths */ }
  }

  persist(): void {
    if (!this.persistFile) return;
    try {
      const snap: StoreSnapshot = {
        products: this.products, orders: this.orders, movements: this.movements,
        waitlist: this.waitlist, loginCodes: this.loginCodes,
        pickupPoints: this.pickupPoints, horecaLeads: this.horecaLeads
      };
      const dir = dirname(this.persistFile);
      mkdirSync(dir, { recursive: true });
      const tmp = `${this.persistFile}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(snap));
      renameSync(tmp, this.persistFile);
      try { this.loadedMtimeMs = statSync(this.persistFile).mtimeMs; } catch { /* ignore */ }
    } catch (e) {
      console.error("[store] persistence write failed:", e instanceof Error ? e.message : e);
    }
  }

  activePickupPoints(city?: string): PickupPoint[] {
    return this.pickupPoints
      .filter((p) => p.active && (!city || p.city.toLowerCase() === city.trim().toLowerCase()))
      .sort((a, b) => a.sort - b.sort)
      .map((p) => clone(p));
  }

  addPickupPoint(input: Omit<PickupPoint, "id">): PickupPoint {
    const point: PickupPoint = { ...input, id: randomUUID() };
    this.pickupPoints.push(point);
    this.persist();
    return clone(point);
  }

  setPickupPointActive(id: string, active: boolean): PickupPoint | undefined {
    const point = this.pickupPoints.find((p) => p.id === id);
    if (!point) return undefined;
    point.active = active;
    this.persist();
    return clone(point);
  }

  createHorecaLead(input: Omit<HorecaLead, "id" | "number" | "token" | "status" | "createdAt">): HorecaLead {
    const lead: HorecaLead = {
      ...input,
      id: randomUUID(),
      number: "B2B-" + String(this.horecaLeads.length + 1).padStart(5, "0"),
      token: randomUUID().replace(/-/g, ""),
      status: "NEW",
      createdAt: new Date().toISOString()
    };
    this.horecaLeads.push(lead);
    this.persist();
    return clone(lead);
  }

  getHorecaLeadByToken(token: string): HorecaLead | undefined {
    const lead = this.horecaLeads.find((l) => l.token === token);
    return lead ? clone(lead) : undefined;
  }

  private enqueue<T>(key: string, fn: () => T): Promise<T> {
    const prev = this.queues.get(key) ?? Promise.resolve();
    const run = prev.then(() => fn());
    this.queues.set(key, run.then(() => undefined, () => undefined));
    return run;
  }

  findVariant(variantId: string): Variant | undefined {
    this.refreshIfNewer();
    for (const p of this.products) {
      const v = p.variants.find((x) => x.id === variantId);
      if (v) return v;
    }
    return undefined;
  }

  findVariantBySku(sku: string): Variant | undefined {
    for (const p of this.products) {
      const v = p.variants.find((x) => x.sku === sku);
      if (v) return v;
    }
    return undefined;
  }

  available(variantId: string): number {
    const v = this.findVariant(variantId);
    return v ? v.onHand - v.reserved : 0;
  }

  private logMovement(m: Omit<StockMovement, "id" | "createdAt">): void {
    this.movements.push({ id: randomUUID(), createdAt: new Date().toISOString(), ...m });
  }

  private addEvent(order: Order, actor: string, action: string, toStatus?: OrderStatus): void {
    const ev: OrderEvent = {
      id: randomUUID(), orderId: order.id, actor, action,
      fromStatus: undefined, toStatus, createdAt: new Date().toISOString()
    };
    order.events.push(ev);
  }

  /** Atomic conditional reservation across all lines: either all lines reserve or none does. */
  async createOrder(input: CreateOrderInput): Promise<Order> {
    // Serialise per first variant to keep behaviour deterministic under concurrency;
    // the check-and-set itself is synchronous, so no interleaving can oversell.
    const keys = input.lines.map((l) => l.variantId).sort().join(",");
    return this.enqueue(keys || "order", () => this.createOrderSync(input));
  }

  private createOrderSync(input: CreateOrderInput): Order {
    this.refreshIfNewer();
    if (input.lines.length === 0) throw new Error("Заказ пуст");
    // Validate all lines first (no partial reservation).
    const resolved: { variant: Variant; qty: number }[] = [];
    const need = new Map<string, number>();
    for (const line of input.lines) {
      if (!Number.isInteger(line.qty) || line.qty <= 0) throw new Error("Некорректное количество товара");
      need.set(line.variantId, (need.get(line.variantId) ?? 0) + line.qty);
    }
    for (const [variantId, qty] of need) {
      const variant = this.findVariant(variantId);
      if (!variant) throw new Error(`Товар не найден: ${variantId}`);
      if (variant.onHand - variant.reserved < qty) {
        throw new Error(`Недостаточно товара на складе: ${variant.sku}`);
      }
      resolved.push({ variant, qty });
    }
    // Conditional update phase.
    for (const { variant, qty } of resolved) {
      variant.reserved += qty;
      this.logMovement({ variantId: variant.id, type: "RESERVE", qty, batch: variant.batch });
    }
    const productById = new Map(this.products.map((p) => [p.id, p]));
    const lines = resolved.map(({ variant, qty }) => ({
      variantId: variant.id,
      productName: productById.get(variant.productId)?.name ?? variant.productId,
      label: variant.label,
      qty,
      unitPriceRub: variant.priceRub
    }));
    const totalRub = input.subtotalRub - input.discountRub + input.deliveryRub;
    const order: Order = {
      id: randomUUID(),
      token: randomUUID().replace(/-/g, ""),
      number: "TG-" + String(this.orders.length + 1).padStart(6, "0"),
      status: input.initialStatus ?? "NEW",
      lines,
      subtotalRub: input.subtotalRub,
      discountRub: input.discountRub,
      deliveryRub: input.deliveryRub,
      totalRub,
      promoCode: input.promoCode,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      telegramId: input.telegramId,
      address: input.address,
      deliveryZoneId: input.deliveryZoneId,
      deliveryProvider: input.deliveryProvider,
      paymentProvider: input.paymentProvider,
      comment: input.comment,
      marketingConsent: input.marketingConsent ?? false,
      reservationExpiresAt: new Date(Date.now() + input.ttlMinutes * 60000).toISOString(),
      reservedCommitted: false,
      createdAt: new Date().toISOString(),
      events: []
    };
    this.orders.push(order);
    for (const { variant, qty } of resolved) {
      const m = this.movements.find((x) => x.type === "RESERVE" && x.variantId === variant.id && x.qty === qty);
      if (m) m.orderId = order.id;
    }
    this.addEvent(order, "system", "Заказ создан, товар зарезервирован", order.status);
    this.persist();
    return clone(order);
  }

  getOrderByToken(token: string): Order | undefined {
    this.refreshIfNewer();
    const o = this.orders.find((x) => x.token === token);
    return o ? clone(o) : undefined;
  }

  getOrderById(id: string): Order | undefined {
    this.refreshIfNewer();
    const o = this.orders.find((x) => x.id === id);
    return o ? clone(o) : undefined;
  }

  transitionOrder(orderId: string, to: OrderStatus, actor: string, meta?: string): Order {
    this.refreshIfNewer();
    const order = this.orders.find((x) => x.id === orderId);
    if (!order) throw new Error("Заказ не найден");
    const from = order.status;
    assertTransition(from, to);
    order.status = to;
    const ev: OrderEvent = {
      id: randomUUID(), orderId: order.id, actor,
      action: meta ?? `Статус изменён: ${from} -> ${to}`,
      fromStatus: from, toStatus: to, createdAt: new Date().toISOString()
    };
    order.events.push(ev);
    this.persist();
    return clone(order);
  }

  /** Commit reservation after payment / COD confirmation: onHand -= qty, reserved -= qty. */
  commitOrder(orderId: string, actor = "system"): Order {
    this.refreshIfNewer();
    const order = this.orders.find((x) => x.id === orderId);
    if (!order) throw new Error("Заказ не найден");
    if (order.reservedCommitted) return clone(order);
    for (const line of order.lines) {
      const v = this.findVariant(line.variantId);
      if (!v) continue;
      v.onHand = Math.max(0, v.onHand - line.qty);
      v.reserved = Math.max(0, v.reserved - line.qty);
      this.logMovement({ variantId: v.id, type: "SALE", qty: line.qty, orderId: order.id, batch: v.batch });
    }
    order.reservedCommitted = true;
    order.reservationExpiresAt = undefined;
    this.addEvent(order, actor, "Резерв подтверждён (продажа)");
    this.persist();
    return clone(order);
  }

  releaseOrder(orderId: string, actor = "system", reason = "Отмена"): Order {
    this.refreshIfNewer();
    const order = this.orders.find((x) => x.id === orderId);
    if (!order) throw new Error("Заказ не найден");
    if (order.reservedCommitted) return clone(order);
    for (const line of order.lines) {
      const v = this.findVariant(line.variantId);
      if (!v) continue;
      v.reserved = Math.max(0, v.reserved - line.qty);
      this.logMovement({ variantId: v.id, type: "RELEASE", qty: line.qty, orderId: order.id, reason, batch: v.batch });
    }
    order.reservedCommitted = true; // reservation no longer active
    order.reservationExpiresAt = undefined;
    this.addEvent(order, actor, `Резерв освобождён (${reason})`);
    this.persist();
    return clone(order);
  }

  /** Expire unpaid reservations past TTL. Returns affected order ids. */
  expireReservations(now = new Date()): string[] {
    this.refreshIfNewer();
    const affected: string[] = [];
    for (const order of [...this.orders]) {
      if (order.reservedCommitted || !order.reservationExpiresAt) continue;
      if (["PAID", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].includes(order.status)) continue;
      if (new Date(order.reservationExpiresAt) <= now) {
        this.releaseOrder(order.id, "worker", "Истёк срок резерва");
        if (order.status === "NEW" || order.status === "AWAITING_PAYMENT") {
          try { this.transitionOrder(order.id, "CANCELLED", "worker", "Отменён: не оплачен в срок"); } catch { /* already terminal */ }
        }
        affected.push(order.id);
      }
    }
    return affected;
  }

  // ---- fast stock operations (admin) ----
  receipt(variantId: string, qty: number, batch?: string): Variant {
    this.refreshIfNewer();
    const v = this.mustVariant(variantId);
    if (qty <= 0) throw new Error("Количество должно быть положительным");
    v.onHand += qty;
    if (batch) v.batch = batch;
    this.logMovement({ variantId, type: "RECEIPT", qty, batch });
    this.notifyWaitlist(variantId);
    this.persist();
    return clone(v);
  }

  writeOff(variantId: string, qty: number, reason = "Списание"): Variant {
    const v = this.mustVariant(variantId);
    if (qty <= 0 || qty > v.onHand - v.reserved) throw new Error("Нельзя списать больше свободного остатка");
    v.onHand -= qty;
    this.logMovement({ variantId, type: "WRITE_OFF", qty, reason, batch: v.batch });
    this.persist();
    return clone(v);
  }

  adjust(variantId: string, delta: number, reason = "Корректировка"): Variant {
    const v = this.mustVariant(variantId);
    const next = v.onHand + delta;
    if (next < v.reserved) throw new Error("Остаток не может быть меньше зарезервированного");
    v.onHand = next;
    this.logMovement({ variantId, type: "ADJUSTMENT", qty: delta, reason, batch: v.batch });
    if (delta > 0) this.notifyWaitlist(variantId);
    this.persist();
    return clone(v);
  }

  setCount(variantId: string, countedOnHand: number): Variant {
    const v = this.mustVariant(variantId);
    if (countedOnHand < v.reserved) throw new Error("Фактический остаток меньше зарезервированного");
    const delta = countedOnHand - v.onHand;
    v.onHand = countedOnHand;
    this.logMovement({ variantId, type: "ADJUSTMENT", qty: delta, reason: "Инвентаризация", batch: v.batch });
    if (delta > 0) this.notifyWaitlist(variantId);
    this.persist();
    return clone(v);
  }

  returnStock(variantId: string, qty: number, reason = "Возврат"): Variant {
    const v = this.mustVariant(variantId);
    v.onHand += qty;
    this.logMovement({ variantId, type: "RETURN", qty, reason, batch: v.batch });
    this.notifyWaitlist(variantId);
    this.persist();
    return clone(v);
  }

  private mustVariant(variantId: string): Variant {
    const v = this.findVariant(variantId);
    if (!v) throw new Error(`Вариант не найден: ${variantId}`);
    return v;
  }

  addWaitlist(variantId: string, phone: string): WaitlistEntry {
    this.mustVariant(variantId);
    const entry: WaitlistEntry = { id: randomUUID(), variantId, phone, notified: false, createdAt: new Date().toISOString() };
    this.waitlist.push(entry);
    this.persist();
    return clone(entry);
  }

  /** Returns pending waitlist phones for a variant and marks them notified. */
  notifyWaitlist(variantId: string): string[] {
    const phones: string[] = [];
    for (const w of this.waitlist) {
      if (w.variantId === variantId && !w.notified) { w.notified = true; phones.push(w.phone); }
    }
    return phones;
  }

  createLoginCode(ttlMinutes = 10): LoginCode {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();
    const entry: LoginCode = {
      token: randomUUID().replace(/-/g, ""), code, confirmed: false,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + ttlMinutes * 60000).toISOString()
    };
    this.loginCodes.push(entry);
    this.persist();
    return clone(entry);
  }

  private loginCodeExpired(entry: LoginCode): boolean {
    return Boolean(entry.expiresAt && new Date(entry.expiresAt).getTime() <= Date.now());
  }

  confirmLoginCodeByCode(code: string, telegramId?: string): LoginCode | undefined {
    const entry = this.loginCodes.find((c) => c.code === code && !c.confirmed && !this.loginCodeExpired(c));
    if (!entry) return undefined;
    entry.confirmed = true;
    entry.telegramId = telegramId;
    this.persist();
    return clone(entry);
  }

  confirmLoginCodeByToken(token: string, telegramId?: string): LoginCode | undefined {
    const entry = this.loginCodes.find((c) => c.token === token && !c.confirmed && !this.loginCodeExpired(c));
    if (!entry) return undefined;
    entry.confirmed = true;
    entry.telegramId = telegramId;
    this.persist();
    return clone(entry);
  }

  getLoginCode(token: string): LoginCode | undefined {
    const e = this.loginCodes.find((c) => c.token === token);
    return e ? clone(e) : undefined;
  }

  lowStockVariants(threshold: number): Variant[] {
    const out: Variant[] = [];
    for (const p of this.products) for (const v of p.variants) {
      if (v.onHand - v.reserved <= threshold) out.push(clone(v));
    }
    return out;
  }
}

export function createSeededStore(): Store {
  return new Store();
}
