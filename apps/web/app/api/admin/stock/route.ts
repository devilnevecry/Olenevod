import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore, addAudit } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

const schema = z.object({
  variantId: z.string().min(1),
  op: z.enum(["adjust", "receipt", "writeoff", "setCount", "return"]),
  qty: z.number().int(),
  batch: z.string().max(60).optional(),
  reason: z.string().max(200).optional()
});

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const { variantId, op, qty, batch, reason } = parsed.data;
  const store = getStore();
  try {
    let variant;
    switch (op) {
      case "adjust": variant = store.adjust(variantId, qty, reason ?? "Быстрая корректировка ±"); break;
      case "receipt": variant = store.receipt(variantId, qty, batch); break;
      case "writeoff": variant = store.writeOff(variantId, qty, reason ?? "Списание"); break;
      case "setCount": variant = store.setCount(variantId, qty); break;
      case "return": variant = store.returnStock(variantId, qty, reason ?? "Возврат"); break;
    }
    addAudit(session.email, `Склад: ${op}`, `${variant.sku} qty=${qty}`);
    return NextResponse.json({ ok: true, variant });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ошибка склада" }, { status: 400 });
  }
}
