import { NextResponse } from "next/server";
import { z } from "zod";
import { validatePromo } from "@venison/core";
import { PROMO_CODES, getState, rateAllow } from "@/lib/store";
import { getClientIp } from "@/lib/client-ip";

const schema = z.object({ code: z.string().min(1).max(40), subtotalRub: z.number().int().min(0) });

export async function POST(req: Request) {
  if (!rateAllow(getState().promoAttempts, getClientIp(req), 30, 60000)) {
    return NextResponse.json({ ok: false, reason: "Слишком много попыток. Подождите минуту." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, reason: "Некорректный запрос" }, { status: 400 });
  const result = validatePromo(parsed.data.code, PROMO_CODES, parsed.data.subtotalRub);
  return NextResponse.json({ ok: result.ok, reason: result.reason, discountRub: result.discountRub, freeShipping: result.freeShipping });
}
