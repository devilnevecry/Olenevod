import { NextResponse } from "next/server";
import { z } from "zod";
import { getState, getStore, rateAllow } from "@/lib/store";
import { getClientIp } from "@/lib/client-ip";
import { notifyAdmin, orderAlertText } from "@/lib/notify";

const schema = z.object({ token: z.string().min(8).max(64) });

/**
 * Confirm a DEMO payment using the secret order-tracking token.
 * Only orders created with paymentProvider="demo" can be confirmed here;
 * real payments (yookassa/cod/invoice) are confirmed by webhook/manager.
 */
export async function POST(req: Request) {
  if (!rateAllow(getState().demoPayAttempts, getClientIp(req), 10, 60000)) {
    return NextResponse.json({ error: "Слишком много попыток. Подождите минуту." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const store = getStore();
  const order = store.orders.find((o) => o.token === parsed.data.token);
  if (!order) return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
  if (order.paymentProvider !== "demo") {
    return NextResponse.json({ error: "Этот заказ оплачивается не демо-режимом" }, { status: 400 });
  }
  if (order.status === "PAID" || order.status === "PACKING" || order.status === "SHIPPED" || order.status === "DELIVERED") {
    return NextResponse.json({ ok: true, status: order.status, alreadyPaid: true });
  }
  try {
    if (order.status === "NEW" || order.status === "AWAITING_PAYMENT") {
      store.transitionOrder(order.id, "PAID", "demo-pay", "Демо-оплата подтверждена клиентом на сайте");
    }
    store.commitOrder(order.id, "demo-pay");
    void notifyAdmin(orderAlertText("paid", order));
    return NextResponse.json({ ok: true, status: "PAID" });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Не удалось подтвердить оплату" }, { status: 409 });
  }
}
