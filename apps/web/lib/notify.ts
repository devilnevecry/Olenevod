import { Notifier } from "@venison/core";
import { getSettings } from "./store";

/**
 * Best-effort admin Telegram notification. Never throws: a broken/absent
 * Telegram integration must not fail orders or payments.
 */
export async function notifyAdmin(text: string): Promise<boolean> {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID ?? "";
  if (!chatId) return false;
  try {
    const notifier = new Notifier(process.env as Record<string, string | undefined>);
    return await notifier.sendTelegram(chatId, text);
  } catch (e) {
    console.error("[notify] failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

export function orderAlertText(kind: "created" | "paid", order: { number: string; totalRub: number; customerPhone: string }): string {
  const brand = getSettings().brand;
  const rub = new Intl.NumberFormat("ru-RU").format(order.totalRub);
  return kind === "created"
    ? `${brand}: новый заказ ${order.number} на ${rub} ₽ (тел. ${order.customerPhone})`
    : `${brand}: заказ ${order.number} оплачен (${rub} ₽, тел. ${order.customerPhone})`;
}
