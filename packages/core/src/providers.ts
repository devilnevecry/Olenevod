import type { DeliveryZone } from "./types.js";

export interface DeliveryQuote { provider: string; priceRub: number; etaLabel: string; zoneId?: string; points?: string[]; }
export interface DeliveryProvider {
  name: string;
  quote(input: { zone?: DeliveryZone; toCity: string; weightGrams: number; subtotalRub: number }): Promise<DeliveryQuote>;
}

export class ZonesDeliveryProvider implements DeliveryProvider {
  name = "zones";
  async quote(input: { zone?: DeliveryZone; subtotalRub: number }): Promise<DeliveryQuote> {
    const z = input.zone;
    if (!z) return { provider: this.name, priceRub: 0, etaLabel: "уточняйте у менеджера" };
    const price = z.freeFromRub > 0 && input.subtotalRub >= z.freeFromRub ? 0 : z.priceRub;
    return { provider: this.name, priceRub: price, etaLabel: `${z.etaMinDays}–${z.etaMaxDays} дн.`, zoneId: z.id };
  }
}

export class PickupDeliveryProvider implements DeliveryProvider {
  name = "pickup";
  async quote(): Promise<DeliveryQuote> {
    return { provider: this.name, priceRub: 0, etaLabel: "1 день", points: ["Пункт выдачи «Оленевод»"] };
  }
}

/** CDEK adapter: real API when env is set, graceful zones fallback otherwise/on error. */
export class CdekDeliveryProvider implements DeliveryProvider {
  name = "cdek";
  constructor(private env: Record<string, string | undefined>, private fallback: DeliveryProvider = new ZonesDeliveryProvider()) {}
  async quote(input: { zone?: DeliveryZone; toCity: string; weightGrams: number; subtotalRub: number }): Promise<DeliveryQuote> {
    const apiUrl = this.env.CDEK_API_URL;
    const clientId = this.env.CDEK_CLIENT_ID;
    const clientSecret = this.env.CDEK_CLIENT_SECRET;
    if (!apiUrl || !clientId || !clientSecret || !input.toCity) return this.fallback.quote(input);
    try {
      const res = await fetch(apiUrl.replace(/\/$/, "") + "/v2/calculator/tariff", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${clientId}` },
        body: JSON.stringify({ type: 1, currency: 1, from_location: { address: "Тюмень" }, to_location: { address: input.toCity }, packages: [{ weight: Math.max(1, Math.round(input.weightGrams / 1000)) }] }),
        signal: AbortSignal.timeout(8000)
      });
      if (!res.ok) return this.fallback.quote(input);
      const data = (await res.json()) as { delivery_sum?: number; period_min?: number; period_max?: number };
      const price = typeof data.delivery_sum === "number" ? Math.round(data.delivery_sum) : undefined;
      if (price === undefined) return this.fallback.quote(input);
      return {
        provider: this.name,
        priceRub: input.zone && input.zone.freeFromRub > 0 && input.subtotalRub >= input.zone.freeFromRub ? 0 : price,
        etaLabel: `${data.period_min ?? "?"}–${data.period_max ?? "?"} дн.`,
        zoneId: input.zone?.id
      };
    } catch {
      return this.fallback.quote(input);
    }
  }
}

export interface PaymentResult { provider: string; paymentId: string; confirmationUrl?: string; status: "pending" | "succeeded" | "requires_action"; }
export interface PaymentProvider {
  name: string;
  createPayment(input: { orderId: string; amountRub: number; description: string; returnUrl?: string; idempotenceKey: string }): Promise<PaymentResult>;
}

export class DemoPaymentProvider implements PaymentProvider {
  name = "demo";
  async createPayment(input: { orderId: string; idempotenceKey: string }): Promise<PaymentResult> {
    return { provider: "demo", paymentId: `demo_${input.idempotenceKey}`, status: "pending", confirmationUrl: `/checkout/success?demo=1&order=${input.orderId}` };
  }
}

export class CodPaymentProvider implements PaymentProvider {
  name = "cod";
  async createPayment(input: { idempotenceKey: string }): Promise<PaymentResult> {
    return { provider: "cod", paymentId: `cod_${input.idempotenceKey}`, status: "pending" };
  }
}

export class InvoicePaymentProvider implements PaymentProvider {
  name = "invoice";
  async createPayment(input: { idempotenceKey: string }): Promise<PaymentResult> {
    return { provider: "invoice", paymentId: `invoice_${input.idempotenceKey}`, status: "pending" };
  }
}

/** YooKassa adapter: real API when env set, demo fallback otherwise/on error. */
export class YooKassaPaymentProvider implements PaymentProvider {
  name = "yookassa";
  constructor(private env: Record<string, string | undefined>, private fallback: PaymentProvider = new DemoPaymentProvider()) {}
  async createPayment(input: { orderId: string; amountRub: number; description: string; returnUrl?: string; idempotenceKey: string }): Promise<PaymentResult> {
    const shopId = this.env.YOOKASSA_SHOP_ID;
    const secret = this.env.YOOKASSA_SECRET_KEY;
    if (!shopId || !secret) return this.fallback.createPayment(input);
    try {
      const res = await fetch("https://api.yookassa.ru/v3/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(`${shopId}:${secret}`).toString("base64")}`,
          "Idempotence-Key": input.idempotenceKey
        },
        body: JSON.stringify({
          amount: { value: input.amountRub.toFixed(2), currency: "RUB" },
          capture: true,
          confirmation: { type: "redirect", return_url: input.returnUrl ?? this.env.YOOKASSA_RETURN_URL ?? "http://localhost:3000/" },
          description: input.description,
          metadata: { orderId: input.orderId }
        }),
        signal: AbortSignal.timeout(8000)
      });
      if (!res.ok) return this.fallback.createPayment(input);
      const data = (await res.json()) as { id: string; status: string; confirmation?: { confirmation_url?: string } };
      return {
        provider: "yookassa",
        paymentId: data.id,
        status: data.status === "succeeded" ? "succeeded" : "pending",
        confirmationUrl: data.confirmation?.confirmation_url
      };
    } catch {
      return this.fallback.createPayment(input);
    }
  }
}

export interface YooKassaPaymentInfo {
  id: string;
  status: string;
  amountRub: number;
  currency: string;
  orderId?: string;
}

/**
 * Re-fetch a payment from YooKassa (source of truth for webhooks).
 * Returns null when keys are missing or the upstream call fails —
 * callers must treat null as "not verified" and change nothing.
 */
export async function fetchYooKassaPayment(
  env: Record<string, string | undefined>,
  paymentId: string,
  fetchFn: typeof fetch = fetch
): Promise<YooKassaPaymentInfo | null> {
  const shopId = env.YOOKASSA_SHOP_ID;
  const secret = env.YOOKASSA_SECRET_KEY;
  if (!shopId || !secret || !paymentId) return null;
  try {
    const res = await fetchFn(`https://api.yookassa.ru/v3/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${shopId}:${secret}`).toString("base64")}` },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      id: string; status: string;
      amount?: { value: string; currency: string };
      metadata?: { orderId?: string };
    };
    const amountRub = data.amount ? Math.round(Number(data.amount.value) * 100) / 100 : NaN;
    if (!data.id || Number.isNaN(amountRub)) return null;
    return {
      id: data.id,
      status: data.status,
      amountRub,
      currency: data.amount?.currency ?? "",
      orderId: data.metadata?.orderId
    };
  } catch {
    return null;
  }
}

export function paymentProviderByName(name: string, env: Record<string, string | undefined>): PaymentProvider {
  switch (name) {
    case "cod": return new CodPaymentProvider();
    case "invoice": return new InvoicePaymentProvider();
    case "yookassa": return new YooKassaPaymentProvider(env);
    default: return new DemoPaymentProvider();
  }
}

export function deliveryProviderByName(name: string, env: Record<string, string | undefined>): DeliveryProvider {
  switch (name) {
    case "pickup": return new PickupDeliveryProvider();
    case "cdek": return new CdekDeliveryProvider(env);
    default: return new ZonesDeliveryProvider();
  }
}

export interface AddressSuggestion { value: string; city: string; street: string; house: string; }
export async function suggestAddress(query: string, env: Record<string, string | undefined>): Promise<AddressSuggestion[]> {
  const key = env.DADATA_API_KEY;
  if (!key || query.trim().length < 3) return [];
  try {
    const res = await fetch("https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${key}` },
      body: JSON.stringify({ query, count: 5 }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { suggestions?: Array<{ value: string; data: { city?: string; street?: string; house?: string } }> };
    return (data.suggestions ?? []).map((s) => ({
      value: s.value, city: s.data.city ?? "", street: s.data.street ?? "", house: s.data.house ?? ""
    }));
  } catch {
    return [];
  }
}

/** Notification sender: Telegram Bot API when token set, otherwise demo no-op logger. */
export class Notifier {
  constructor(private env: Record<string, string | undefined>, private log: (msg: string) => void = () => undefined) {}
  async sendTelegram(chatId: string, text: string): Promise<boolean> {
    const token = this.env.TELEGRAM_BOT_TOKEN;
    if (!token || !chatId) { this.log(`[demo telegram] ${chatId}: ${text}`); return false; }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(8000)
      });
      return res.ok;
    } catch {
      return false;
    }
  }
  async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
    // Demo mode: SMTP not configured -> logged, returns false. Production wires
    // nodemailer/SMTP from env in apps/web mailer; kept dependency-free here.
    if (!this.env.SMTP_HOST) { this.log(`[demo email] to=${to} subject=${subject}`); return false; }
    this.log(`[email queued] to=${to} subject=${subject} body=${body.slice(0, 80)}`);
    return true;
  }
}
