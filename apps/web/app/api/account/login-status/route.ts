import { NextResponse } from "next/server";
import { getState, getStore } from "@/lib/store";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const store = getStore();
  const entry = store.getLoginCode(token);
  if (!entry) return NextResponse.json({ error: "Код не найден" }, { status: 404 });
  const phone = getState().loginCodesPhone.get(token);
  const orders = entry.confirmed && phone
    ? store.orders.filter((o) => o.customerPhone === phone)
    : entry.confirmed && entry.telegramId
      ? store.orders.filter((o) => o.telegramId === entry.telegramId)
      : [];
  return NextResponse.json({ confirmed: entry.confirmed, phone, orders });
}
