import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizePhone } from "@venison/core";
import { getState, getStore } from "@/lib/store";

const schema = z.object({ phone: z.string().min(10).max(30) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Телефон должен быть в формате +7" }, { status: 400 });
  const entry = getStore().createLoginCode();
  getState().loginCodesPhone.set(entry.token, phone);
  // Demo: code is returned for local testing; in production it is delivered
  // only inside the Telegram bot via the login_<token> deep link.
  return NextResponse.json({ token: entry.token, code: entry.code, phone });
}
