import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";

const schema = z.object({ variantId: z.string().min(1) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const variant = getStore().findVariant(parsed.data.variantId);
  if (!variant || variant.onHand - variant.reserved <= 0) {
    return NextResponse.json({ error: "Товар недоступен" }, { status: 404 });
  }
  const product = getStore().products.find((p) => p.id === variant.productId);
  return NextResponse.json({ variantId: variant.id, priceRub: variant.priceRub, sku: variant.sku, label: variant.label, weightGrams: variant.weightGrams, available: variant.onHand - variant.reserved, productSlug: product?.slug ?? "", productName: product?.name ?? "" });
}
