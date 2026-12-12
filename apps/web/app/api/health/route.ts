import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    ok: true,
    service: "web",
    products: store.products.length,
    orders: store.orders.length,
    time: new Date().toISOString()
  });
}
