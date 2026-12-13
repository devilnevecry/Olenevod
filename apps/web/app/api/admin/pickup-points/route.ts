import { NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeText } from "@venison/core";
import { getStore, addAudit } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

export async function GET(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  return NextResponse.json({ pickupPoints: getStore().pickupPoints });
}

const createSchema = z.object({
  city: z.string().min(2).max(80),
  name: z.string().min(2).max(160),
  address: z.string().min(5).max(300),
  note: z.string().max(300).optional(),
  active: z.boolean().default(true)
});

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Проверьте город, название и адрес точки" }, { status: 400 });
  const store = getStore();
  const point = store.addPickupPoint({
    city: sanitizeText(parsed.data.city, 80),
    name: sanitizeText(parsed.data.name, 160),
    address: sanitizeText(parsed.data.address, 300),
    note: parsed.data.note ? sanitizeText(parsed.data.note, 300) : undefined,
    active: parsed.data.active,
    sort: store.pickupPoints.length + 1
  });
  addAudit(session.email, "Точка выдачи создана", `${point.city}: ${point.address}`);
  return NextResponse.json({ ok: true, point }, { status: 201 });
}

const patchSchema = z.object({ id: z.string().min(1), active: z.boolean() });

export async function PATCH(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const point = getStore().setPickupPointActive(parsed.data.id, parsed.data.active);
  if (!point) return NextResponse.json({ error: "Точка не найдена" }, { status: 404 });
  addAudit(session.email, point.active ? "Точка выдачи включена" : "Точка выдачи выключена", point.address);
  return NextResponse.json({ ok: true, point });
}
