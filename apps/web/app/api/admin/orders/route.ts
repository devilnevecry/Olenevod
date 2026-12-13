import { NextResponse } from "next/server";
import { z } from "zod";
import type { OrderStatus } from "@venison/core";
import { getStore, addAudit } from "@/lib/store";
import { notifyAdmin, orderAlertText } from "@/lib/notify";
import { requireAdmin, unauthorized } from "../guard";

const schema = z.object({
  orderId: z.string().min(1),
  toStatus: z.enum(["NEW", "AWAITING_PAYMENT", "PAID", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  trackingNumber: z.string().max(80).optional(),
  commit: z.boolean().optional(),
  release: z.boolean().optional()
});

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const store = getStore();
  const { orderId, toStatus, trackingNumber, commit, release } = parsed.data;
  try {
    let order = store.getOrderById(orderId);
    if (!order) return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
    if (trackingNumber !== undefined) {
      const stored = store.orders.find((o) => o.id === orderId)!;
      stored.trackingNumber = trackingNumber || undefined;
      order = store.getOrderById(orderId)!;
    }
    if (commit) order = store.commitOrder(orderId, session.email);
    if (release) order = store.releaseOrder(orderId, session.email, "Отмена администратором");
    if (toStatus && toStatus !== order.status) {
      order = store.transitionOrder(orderId, toStatus as OrderStatus, session.email);
    }
    addAudit(session.email, "Заказ обновлён", `${order.number} -> ${order.status}`);
    if (commit || toStatus === "PAID") void notifyAdmin(orderAlertText("paid", order));
    return NextResponse.json({ ok: true, order: store.getOrderById(orderId) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ошибка обновления заказа" }, { status: 400 });
  }
}
