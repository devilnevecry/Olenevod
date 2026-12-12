import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizePhone } from "@venison/core";
import { getStore } from "@/lib/store";

const schema = z.object({ variantId: z.string().min(1), phone: z.string().min(10).max(30) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Телефон должен быть в формате +7" }, { status: 400 });
  try {
    const entry = getStore().addWaitlist(parsed.data.variantId, phone);
    return NextResponse.json({ ok: true, id: entry.id }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Товар не найден" }, { status: 404 });
  }
}
