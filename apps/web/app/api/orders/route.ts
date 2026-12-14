import { NextResponse } from "next/server";
import { z } from "zod";
import {
  calcColdChainShipping, deliveryPrice, normalizePhone, paymentProviderByName,
  sanitizeText, stockIssueMessage, validateCartStock, validatePromo, DELIVERY_ZONES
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
  cityName: z.string().max(80).optional(),
  deliveryZoneId: z.string().min(1).optional(),
  deliveryProvider: z.enum(["zones", "pickup", "cdek"]).default("zones"),
  pickupPointId: z.string().max(64).optional(),
  paymentProvider: z.enum(["demo", "yookassa", "cod", "invoice"]).default("demo"),
  promoCode: z.string().max(40).optional(),
  comment: z.string().max(1000).optional(),
  marketingConsent: z.boolean().optional()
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
  const customerName = sanitizeText(body.customerName, 100);
  const address = sanitizeText(body.address, 300);
  const comment = body.comment ? sanitizeText(body.comment, 1000) : undefined;
  if (customerName.length < 2 || address.length < 5) {
    return NextResponse.json({ error: "Проверьте имя и адрес: только текст без служебных символов." }, { status: 400 });
  }

  // Live stock detail + subtotal/weight from current variants (never trust client prices).
  let subtotalRub = 0;
  let totalWeightGrams = 0;
  const stockLines = body.lines.map((line) => {
    const variant = store.findVariant(line.variantId);
    const product = variant ? store.products.find((p) => p.id === variant.productId) : undefined;
    if (variant) {
      subtotalRub += variant.priceRub * line.qty;
      totalWeightGrams += variant.weightGrams * line.qty;
    }
    return {
      variantId: line.variantId,
      qty: line.qty,
      name: product?.name ?? line.variantId,
      available: variant ? Math.max(0, variant.onHand - variant.reserved) : 0
    };
  });
  const issues = validateCartStock(stockLines);
  if (issues.length > 0) {
    return NextResponse.json({
      error: "Часть товаров закончилась, пока вы оформляли заказ:",
      issues,
      messages: issues.map(stockIssueMessage)
    }, { status: 409 });
  }

  let discountRub = 0;
  let promoFreeShipping = false;
  if (body.promoCode) {
    const promo = validatePromo(body.promoCode, PROMO_CODES, subtotalRub);
    if (!promo.ok) return NextResponse.json({ error: promo.reason ?? "Промокод не подошёл" }, { status: 400 });
    discountRub = promo.discountRub;
    promoFreeShipping = promo.freeShipping;
  }

  // Payment mode gate: demo-pay is unavailable once live YooKassa mode is on.
  const liveYooKassa = settings.paymentMode === "yookassa";
  if (liveYooKassa && body.paymentProvider === "demo") {
    return NextResponse.json({ error: "Демо-оплата отключена: выберите онлайн-оплату ЮKassa." }, { status: 400 });
  }

  if (settings.localPilot && body.paymentProvider === "demo") {
    return NextResponse.json({ error: "Пилотный запуск: демо-оплата недоступна. Выберите оплату при получении или счёт для юрлиц." }, { status: 400 });
  }
  if (settings.localPilot && body.cityName && body.cityName.trim().toLowerCase() !== "воркута") {
    return NextResponse.json({ error: "На пилотном этапе продаём только в Воркуте (самовывоз и курьер по городу)." }, { status: 400 });
  }

  let deliveryRub = 0;
  let deliveryZoneId = body.deliveryZoneId ?? "moscow";
  let finalAddress = address;
  if (body.deliveryProvider === "pickup") {
    const point = body.pickupPointId
      ? store.pickupPoints.find((p) => p.id === body.pickupPointId && p.active)
      : undefined;
    if (body.pickupPointId && !point) {
      return NextResponse.json({ error: "Выбранный пункт выдачи недоступен" }, { status: 400 });
    }
    if (settings.localPilot && point && point.city.toLowerCase() !== "воркута") {
      return NextResponse.json({ error: "На пилотном этапе доступен только самовывоз в Воркуте." }, { status: 400 });
    }
    deliveryRub = 0;
    if (point) {
      deliveryZoneId = point.city.toLowerCase().replace(/\s+/g, "-");
      finalAddress = `${address} · Самовывоз: ${point.address}`;
    }
  } else if (body.cityName) {
    const quote = calcColdChainShipping({
      cityName: body.cityName,
      weightGrams: totalWeightGrams,
      subtotalRub: subtotalRub - discountRub,
      freeFromRub: settings.freeShippingFromRub,
      boxRub: settings.shippingBoxRub,
      perKgRub: settings.shippingPerKgRub
    });
    deliveryRub = promoFreeShipping ? 0 : quote.priceRub;
    deliveryZoneId = quote.city ? quote.city.name.toLowerCase().replace(/\s+/g, "-") : deliveryZoneId;
  } else {
    const zone = DELIVERY_ZONES.find((z) => z.id === body.deliveryZoneId);
    deliveryRub = deliveryPrice(zone, subtotalRub - discountRub, settings.freeShippingFromRub, promoFreeShipping);
  }

  try {
    const order = await store.createOrder({
      lines: body.lines,
      subtotalRub,
      discountRub,
      deliveryRub,
      customerName,
      customerPhone: phone,
      customerEmail: body.customerEmail || undefined,
      address: finalAddress,
      deliveryZoneId,
      deliveryProvider: body.deliveryProvider,
      paymentProvider: body.paymentProvider,
      promoCode: body.promoCode?.toUpperCase(),
      comment,
      marketingConsent: body.marketingConsent ?? false,
      ttlMinutes: settings.reservationTtlMinutes,
      initialStatus: body.paymentProvider === "demo" ? "AWAITING_PAYMENT" : "NEW"
    });

    const mergedEnv: Record<string, string | undefined> = {
      YOOKASSA_SHOP_ID: process.env.YOOKASSA_SHOP_ID || settings.yookassaShopId || undefined,
      YOOKASSA_SECRET_KEY: process.env.YOOKASSA_SECRET_KEY || settings.yookassaSecretKey || undefined,
      YOOKASSA_RETURN_URL: process.env.YOOKASSA_RETURN_URL || process.env.NEXT_PUBLIC_SITE_URL,
      CDEK_API_URL: process.env.CDEK_API_URL,
      CDEK_CLIENT_ID: process.env.CDEK_CLIENT_ID,
      CDEK_CLIENT_SECRET: process.env.CDEK_CLIENT_SECRET,
      DADATA_API_KEY: process.env.DADATA_API_KEY,
      TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
      SMTP_HOST: process.env.SMTP_HOST
    };
    const payments = paymentProviderByName(body.paymentProvider, mergedEnv);
    const payment = await payments.createPayment({
      orderId: order.id,
      amountRub: order.totalRub,
      description: `Заказ ${order.number} — ${settings.brand}`,
      idempotenceKey: order.id
    });

    const stored = store.orders.find((o) => o.id === order.id);
    if (stored) stored.paymentId = payment.paymentId;

    void notifyAdmin(orderAlertText("created", order));
    const lowAfter = stockLines
      .map((l) => ({ name: l.name, left: l.available - l.qty }))
      .filter((l) => l.left <= settings.lowStockThreshold);
    if (lowAfter.length > 0) {
      void notifyAdmin(`${settings.brand}: низкий остаток после заказа ${order.number}: ${lowAfter.map((l) => `${l.name} — ${l.left} шт.`).join(", ")}`);
    }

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
