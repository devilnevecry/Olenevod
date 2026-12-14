import { NextResponse } from "next/server";
import { z } from "zod";
import { getSettings, addAudit, saveServerState } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

const schema = z.object({
  brand: z.string().min(1).max(60).optional(),
  legalName: z.string().max(200).optional(),
  inn: z.string().max(20).optional(),
  ogrn: z.string().max(20).optional(),
  kpp: z.string().max(20).optional(),
  okpo: z.string().max(20).optional(),
  chairman: z.string().max(160).optional(),
  sellerMode: z.enum(["psk", "self-employed"]).optional(),
  address: z.string().max(300).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().max(120).optional(),
  freeShippingFromRub: z.number().int().min(0).optional(),
  reservationTtlMinutes: z.number().int().min(1).max(1440).optional(),
  lowStockThreshold: z.number().int().min(0).max(999).optional(),
  yandexMetrikaId: z.string().max(30).optional(),
  googleAnalyticsId: z.string().regex(/^(G-[A-Z0-9]+)?$/).max(30).optional(),
  socialVk: z.string().max(200).optional(),
  socialTelegramChannel: z.string().max(200).optional(),
  socialTelegramBot: z.string().max(200).optional(),
  socialMax: z.string().max(200).optional(),
  socialDzen: z.string().max(200).optional(),
  socialRutube: z.string().max(200).optional(),
  paymentMode: z.enum(["demo", "yookassa"]).optional(),
  yookassaShopId: z.string().max(40).optional(),
  yookassaSecretKey: z.string().max(200).optional(),
  shippingBoxRub: z.number().int().min(0).max(100000).optional(),
  shippingPerKgRub: z.number().int().min(0).max(100000).optional(),
  wholesaleMinKg: z.number().int().min(1).max(100000).optional(),
  wholesaleTier1Percent: z.number().int().min(0).max(90).optional(),
  wholesaleTier2Percent: z.number().int().min(0).max(90).optional(),
  wholesaleTier3Percent: z.number().int().min(0).max(90).optional(),
  localPilot: z.boolean().optional()
});

export async function PATCH(req: Request) {
  const session = await requireAdmin(req, ["OWNER"]);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректные настройки" }, { status: 400 });
  const { yookassaSecretKey, ...rest } = parsed.data;
  Object.assign(getSettings(), rest);
  if (yookassaSecretKey && yookassaSecretKey !== "***") getSettings().yookassaSecretKey = yookassaSecretKey;
  saveServerState();
  addAudit(session.email, "Настройки магазина обновлены");
  return NextResponse.json({ ok: true, settings: getSettings() });
}
