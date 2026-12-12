import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { addAudit } from "@/lib/store";

const schema = z.object({
  event: z.string().optional(),
  object: z.object({
    id: z.string(),
    status: z.string(),
    metadata: z.object({ orderId: z.string().optional() }).optional()
  }).optional()
});

/** YooKassa webhook: marks order PAID + commits reservation on payment.succeeded. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !parsed.data.object) return NextResponse.json({ ok: false }, { status: 400 });
  const { object } = parsed.data;
  const orderId = object.metadata?.orderId;
  if (!orderId) return NextResponse.json({ ok: true });
  const store = getStore();
  const order = store.getOrderById(orderId);
  if (!order) return NextResponse.json({ ok: true });
  if (object.status === "succeeded") {
    try {
      if (order.status === "NEW" || order.status === "AWAITING_PAYMENT") {
        store.transitionOrder(order.id, "PAID", "webhook:yookassa", "Оплата подтверждена ЮKassa");
      }
      store.commitOrder(order.id, "webhook:yookassa");
      addAudit("webhook:yookassa", "Оплата подтверждена", order.number);
    } catch { /* idempotent: already processed */ }
  }
  return NextResponse.json({ ok: true });
}
