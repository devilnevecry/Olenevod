import { NextResponse } from "next/server";
import { z } from "zod";
import { validateCartStock, stockIssueMessage } from "@venison/core";
import { getStore } from "@/lib/store";

const schema = z.object({
  lines: z.array(z.object({ variantId: z.string().min(1), qty: z.number().int().min(1).max(999) })).min(1).max(100)
});

/** Live stock re-validation before checkout (stock may have dropped while browsing). */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Некорректная корзина" }, { status: 400 });
  const store = getStore();
  const lines = parsed.data.lines.map((l) => {
    const variant = store.findVariant(l.variantId);
    const product = variant ? store.products.find((p) => p.id === variant.productId) : undefined;
    return {
      variantId: l.variantId,
      qty: l.qty,
      name: product?.name ?? l.variantId,
      available: variant ? Math.max(0, variant.onHand - variant.reserved) : 0
    };
  });
  const issues = validateCartStock(lines);
  return NextResponse.json({
    ok: issues.length === 0,
    issues,
    messages: issues.map(stockIssueMessage)
  });
}
