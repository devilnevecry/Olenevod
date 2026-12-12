import { NextResponse } from "next/server";
import { z } from "zod";
import { parseStockCsv, stockToCsv } from "@venison/core";
import { getStore, addAudit } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

export async function GET(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const store = getStore();
  const rows = store.products.flatMap((p) => p.variants.map((v) => ({
    sku: v.sku, onHand: v.onHand, reserved: v.reserved, available: v.onHand - v.reserved
  })));
  return new NextResponse(stockToCsv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=stock.csv" }
  });
}

const schema = z.object({ csv: z.string().min(1).max(200000) });

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const store = getStore();
  try {
    const rows = parseStockCsv(parsed.data.csv);
    let updated = 0;
    for (const row of rows) {
      const variant = store.findVariantBySku(row.sku);
      if (!variant) throw new Error(`Артикул не найден: ${row.sku}`);
      store.setCount(variant.id, row.onHand);
      updated++;
    }
    addAudit(session.email, "Импорт склада из CSV", `Строк: ${updated}`);
    return NextResponse.json({ ok: true, updated });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ошибка импорта CSV" }, { status: 400 });
  }
}
