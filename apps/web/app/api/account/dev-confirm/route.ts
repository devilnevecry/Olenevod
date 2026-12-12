import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";

const schema = z.object({ token: z.string().min(1), telegramId: z.string().optional() });

export async function POST(req: Request) {
  const enabled = process.env.DEV_CONFIRM_ENABLED === "true" || (process.env.NODE_ENV !== "production" && process.env.DEV_CONFIRM_ENABLED !== "false");
  if (!enabled) return NextResponse.json({ error: "Dev-подтверждение выключено. Подтвердите вход в Telegram-боте." }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const entry = getStore().confirmLoginCodeByToken(parsed.data.token, parsed.data.telegramId ?? "dev-user");
  if (!entry) return NextResponse.json({ error: "Код не найден или уже подтверждён" }, { status: 404 });
  return NextResponse.json({ ok: true, telegramId: entry.telegramId });
}
