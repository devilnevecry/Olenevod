import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeInn, normalizePhone, sanitizeText, validateInn, wholesaleTierForWeight } from "@venison/core";
import { getSettings, getState, getStore, rateAllow } from "@/lib/store";
import { getClientIp } from "@/lib/client-ip";
import { notifyAdmin } from "@/lib/notify";

const schema = z.object({
  companyName: z.string().min(2).max(160),
  inn: z.string().min(10).max(14),
  city: z.string().min(2).max(80),
  contactName: z.string().min(2).max(100),
  phone: z.string().min(10).max(30),
  email: z.string().email().optional().or(z.literal("")),
  estimatedWeightKg: z.number().positive().max(100000),
  cuts: z.string().max(500).optional(),
  comment: z.string().max(1000).optional()
});

export async function POST(req: Request) {
  if (!rateAllow(getState().checkoutAttempts, `horeca:${getClientIp(req)}`, 5, 60000)) {
    return NextResponse.json({ error: "Слишком много заявок. Подождите минуту." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Проверьте поля заявки: компания, ИНН, город, контакт и телефон +7." }, { status: 400 });
  }
  const body = parsed.data;
  const inn = normalizeInn(body.inn);
  if (!validateInn(inn)) {
    return NextResponse.json({ error: "ИНН не прошёл проверку контрольной цифры. Проверьте номер." }, { status: 400 });
  }
  const phone = normalizePhone(body.phone);
  if (!phone) return NextResponse.json({ error: "Телефон должен быть в формате +7 (российский номер)" }, { status: 400 });

  const settings = getSettings();
  if (body.estimatedWeightKg < settings.wholesaleMinKg) {
    return NextResponse.json({ error: `Оптовый заказ — от ${settings.wholesaleMinKg} кг. Для меньших объёмов воспользуйтесь обычным каталогом.` }, { status: 400 });
  }
  const cfg = {
    minKg: settings.wholesaleMinKg,
    tier1Percent: settings.wholesaleTier1Percent,
    tier2Percent: settings.wholesaleTier2Percent,
    tier3Percent: settings.wholesaleTier3Percent
  };
  const tier = wholesaleTierForWeight(body.estimatedWeightKg, cfg);
  const lead = getStore().createHorecaLead({
    companyName: sanitizeText(body.companyName, 160),
    inn,
    city: sanitizeText(body.city, 80),
    contactName: sanitizeText(body.contactName, 100),
    phone,
    email: body.email || undefined,
    estimatedWeightKg: Math.round(body.estimatedWeightKg * 10) / 10,
    cuts: body.cuts ? sanitizeText(body.cuts, 500) : undefined,
    comment: body.comment ? sanitizeText(body.comment, 1000) : undefined,
    discountPercent: tier.discountPercent
  });

  void notifyAdmin(
    `${settings.brand}: новая HoReCa-заявка ${lead.number} — ${lead.companyName} (ИНН ${lead.inn}), ${lead.estimatedWeightKg} кг, ${lead.city}, скидка ${lead.discountPercent}%, тел. ${lead.phone}`
  );

  return NextResponse.json({
    ok: true,
    number: lead.number,
    token: lead.token,
    discountPercent: lead.discountPercent,
    tierLabel: tier.label,
    invoiceUrl: `/api/horeca/invoice?token=${lead.token}`
  }, { status: 201 });
}
