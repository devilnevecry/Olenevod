import { NextResponse } from "next/server";
import { z } from "zod";
import { getSettings, addAudit } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

const schema = z.object({
  brand: z.string().min(1).max(60).optional(),
  legalName: z.string().max(160).optional(),
  inn: z.string().max(20).optional(),
  ogrn: z.string().max(20).optional(),
  address: z.string().max(300).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().max(120).optional(),
  freeShippingFromRub: z.number().int().min(0).optional(),
  reservationTtlMinutes: z.number().int().min(1).max(1440).optional(),
  lowStockThreshold: z.number().int().min(0).max(999).optional(),
  yandexMetrikaId: z.string().max(30).optional()
});

export async function PATCH(req: Request) {
  const session = await requireAdmin(req, ["OWNER"]);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректные настройки" }, { status: 400 });
  Object.assign(getSettings(), parsed.data);
  addAudit(session.email, "Настройки магазина обновлены");
  return NextResponse.json({ ok: true, settings: getSettings() });
}
