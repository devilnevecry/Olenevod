import type { Store } from "@venison/core";

export type NotifyFn = (chatId: string, text: string) => Promise<boolean>;

/** 1) Expire unpaid reservations past TTL (releases stock, cancels order). */
export function expireReservationsJob(store: Store, now = new Date()): string[] {
  return store.expireReservations(now);
}

/**
 * 2) Low-stock alerts with in-run deduplication: each variant is alerted
 * at most once per process run-set. Pass a persistent Set across ticks to
 * avoid repeat spam; clear entries when stock recovers above threshold.
 */
export function lowStockJob(
  store: Store,
  notify: NotifyFn,
  adminChatId: string,
  threshold: number,
  alreadyAlerted = new Set<string>()
): { alerted: string[]; recovered: string[] } {
  const low = store.lowStockVariants(threshold);
  const lowIds = new Set(low.map((v) => v.sku));
  const alerted: string[] = [];
  for (const v of low) {
    if (alreadyAlerted.has(v.sku)) continue;
    alreadyAlerted.add(v.sku);
    alerted.push(v.sku);
    void notify(adminChatId, `Низкий остаток: ${v.sku} доступно ${v.onHand - v.reserved} (порог ${threshold})`);
  }
  const recovered: string[] = [];
  for (const sku of [...alreadyAlerted]) {
    if (!lowIds.has(sku)) { alreadyAlerted.delete(sku); recovered.push(sku); }
  }
  return { alerted, recovered };
}

/** 3) Back-in-stock notifications for waitlist entries. */
export function backInStockJob(store: Store, notifyByPhone: (phone: string, text: string) => Promise<boolean>): number {
  let sent = 0;
  for (const product of store.products) {
    for (const variant of product.variants) {
      if (variant.onHand - variant.reserved <= 0) continue;
      const phones = store.notifyWaitlist(variant.id);
      for (const phone of phones) {
        void notifyByPhone(phone, `Товар снова в наличии: ${product.name} (${variant.label}), ${variant.sku}`);
        sent++;
      }
    }
  }
  return sent;
}

export interface WorkerJobs {
  runExpire(): string[];
  runLowStock(): { alerted: string[]; recovered: string[] };
  runBackInStock(): number;
}

export function createWorkerJobs(
  store: Store,
  notify: NotifyFn,
  adminChatId: string,
  threshold: number
): WorkerJobs {
  const alerted = new Set<string>();
  return {
    runExpire: () => expireReservationsJob(store),
    runLowStock: () => lowStockJob(store, notify, adminChatId, threshold, alerted),
    runBackInStock: () => backInStockJob(store, (phone, text) => notify(adminChatId, `[waitlist ${phone}] ${text}`))
  };
}
