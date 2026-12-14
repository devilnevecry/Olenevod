import { NextResponse } from "next/server";
import { Notifier } from "@venison/core";
import { requireAdmin, unauthorized } from "../guard";

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID ?? "";
  const notifier = new Notifier(process.env as Record<string, string | undefined>);
  const sent = await notifier.sendTelegram(chatId, "Тестовое сообщение из админки «Оленевод». Бот работает.");
  return NextResponse.json({ ok: true, sentToTelegram: sent, demo: !process.env.TELEGRAM_BOT_TOKEN });
}
