import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DELIVERY_ZONES, deliveryPrice, normalizePhone, paymentProviderByName, validatePromo
} from "@venison/core";
import { getSettings, getState, getStore, PROMO_CODES, rateAllow } from "@/lib/store";
import { getClientIp } from "@/lib/client-ip";
import { notifyAdmin, orderAlertText } from "@/lib/notify";

const schema = z.object({
  lines: z.array(z.object({ variantId: z.string().min(1), qty: z.number().int().min(1).max(99) })).min(1),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(10).max(30),
  customerEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().min(5).max(300),
  deliveryZoneId: z.string().min(1),
  deliveryProvider: z.enum(["zones", "pickup", "cdek"]).default("zones"),
  paymentProvider: z.enum(["demo", "yookassa", "cod", "invoice"]).default("demo"),
  promoCode: z.string().max(40).optional(),
  comment: z.string().max(1000).optional()
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!rateAllow(getState().checkoutAttempts, ip, 10, 60000)) {
    return NextResponse.json({ error: "Слишком много попыток. Подождите минуту." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Проверьте данные заказа: имя, телефон +7, адрес и товары." }, { status: 400 });
  }
  const body = parsed.data;
  const phone = normalizePhone(body.customerPhone);
  if (!phone) return NextResponse.json({ error: "Телефон должен быть в формате +7 (российский номер)" }, { status: 400 });

  const store = getStore();
  const settings = getSettings();

  let subtotalRub = 0;
  for (const line of body.lines) {
    const variant = store.findVariant(line.variantId);
    if (!variant) return NextResponse.json({ error: "Товар из корзины больше не продаётся" }, { status: 400 });
    subtotalRub += variant.priceRub * line.qty;
  }

  let discountRub = 0;
  let promoFreeShipping = false;
  if (body.promoCode) {
    const promo = validatePromo(body.promoCode, PROMO_CODES, subtotalRub);
    if (!promo.ok) return NextResponse.json({ error: promo.reason ?? "Промокод не подошёл" }, { status: 400 });
    discountRub = promo.discountRub;
    promoFreeShipping = promo.freeShipping;
  }

  const zone = DELIVERY_ZONES.find((z) => z.id === body.deliveryZoneId);
  const deliveryRub = body.deliveryProvider === "pickup" ? 0 : deliveryPrice(zone, subtotalRub - discountRub, settings.freeShippingFromRub, promoFreeShipping);

  try {
    const order = await store.createOrder({
      lines: body.lines,
      subtotalRub,
      discountRub,
      deliveryRub,
      customerName: body.customerName,
      customerPhone: phone,
      customerEmail: body.customerEmail || undefined,
      address: body.address,
      deliveryZoneId: body.deliveryZoneId,
      deliveryProvider: body.deliveryProvider,
      paymentProvider: body.paymentProvider,
      promoCode: body.promoCode?.toUpperCase(),
      comment: body.comment,
      ttlMinutes: settings.reservationTtlMinutes,
      initialStatus: body.paymentProvider === "demo" ? "AWAITING_PAYMENT" : "NEW"
    });

    const env = process.env as Record<string, string | undefined>;
    const payments = paymentProviderByName(body.paymentProvider, env);
    const payment = await payments.createPayment({
      orderId: order.id,
      amountRub: order.totalRub,
      description: `Заказ ${order.number} — ${settings.brand}`,
      idempotenceKey: order.id
    });

    const stored = store.orders.find((o) => o.id === order.id);
    if (stored) stored.paymentId = payment.paymentId;

    // Admin alert (best-effort; demo payment stays unpaid until confirmed).
    void notifyAdmin(orderAlertText("created", order));

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      number: order.number,
      token: order.token,
      totalRub: order.totalRub,
      paymentProvider: payment.provider,
      paymentUrl: payment.confirmationUrl
    }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Не удалось оформить заказ" }, { status: 409 });
  }
}
