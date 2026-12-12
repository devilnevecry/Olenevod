import { NextResponse } from "next/server";
import { z } from "zod";
import { validatePromo } from "@venison/core";
import { PROMO_CODES } from "@/lib/store";

const schema = z.object({ code: z.string().min(1).max(40), subtotalRub: z.number().int().min(0) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, reason: "Некорректный запрос" }, { status: 400 });
  const result = validatePromo(parsed.data.code, PROMO_CODES, parsed.data.subtotalRub);
  return NextResponse.json({ ok: result.ok, reason: result.reason, discountRub: result.discountRub, freeShipping: result.freeShipping });
}
