import { NextResponse } from "next/server";
import { getSettings, getState, getStore } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

export async function GET(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const store = getStore();
  const byStatus: Record<string, number> = {};
  for (const o of store.orders) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
  return NextResponse.json({
    ordersCount: store.orders.length,
    byStatus,
    recentOrders: [...store.orders].slice(-20).reverse(),
    lowStock: store.lowStockVariants(getSettings().lowStockThreshold),
    movements: [...store.movements].slice(-50).reverse(),
    products: store.products,
    settings: { ...getSettings(), yookassaSecretKey: getSettings().yookassaSecretKey ? "***" : "" },
    admins: getState().admins.map((a) => ({ email: a.email, name: a.name, role: a.role })),
    audit: getState().audit.slice(0, 80),
    waitlist: store.waitlist,
    pickupPoints: store.pickupPoints,
    horecaLeads: store.horecaLeads
  });
}
