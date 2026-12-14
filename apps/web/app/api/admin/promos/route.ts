import { NextResponse } from "next/server";
import { z } from "zod";
import { PROMO_CODES, addAudit, saveServerState } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

export async function GET(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  return NextResponse.json({ promos: PROMO_CODES });
}

const schema = z.object({
  code: z.string().min(3).max(40),
  type: z.enum(["PERCENT", "FIXED", "FREESHIP"]),
  value: z.number().int().min(0),
  minOrderRub: z.number().int().min(0).optional(),
  active: z.boolean().default(true)
});

export async function POST(req: Request) {
  const session = await requireAdmin(req, ["OWNER"]);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный промокод" }, { status: 400 });
  const code = parsed.data.code.toUpperCase();
  if (PROMO_CODES.some((p) => p.code.toUpperCase() === code)) {
    return NextResponse.json({ error: "Промокод уже существует" }, { status: 409 });
  }
  PROMO_CODES.push({ code, type: parsed.data.type, value: parsed.data.value, minOrderRub: parsed.data.minOrderRub, active: parsed.data.active });
  saveServerState();
  addAudit(session.email, "Промокод создан", code);
  return NextResponse.json({ ok: true }, { status: 201 });
}
