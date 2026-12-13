import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { getStore, addAudit } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

const patchSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(2).max(160).optional(),
  shortDescription: z.string().max(300).optional(),
  description: z.string().max(4000).optional(),
  composition: z.string().max(1000).optional(),
  kcalPer100g: z.number().min(0).max(2000).optional(),
  proteinPer100g: z.number().min(0).max(100).optional(),
  fatPer100g: z.number().min(0).max(100).optional(),
  carbsPer100g: z.number().min(0).max(100).optional(),
  variantId: z.string().optional(),
  priceRub: z.number().int().min(1).optional()
});

export async function PATCH(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const store = getStore();
  const product = store.products.find((p) => p.id === parsed.data.productId);
  if (!product) return NextResponse.json({ error: "Товар не найден" }, { status: 404 });
  const { variantId, priceRub, ...fields } = parsed.data;
  Object.assign(product, fields);
  if (variantId && priceRub) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) variant.priceRub = priceRub;
  }
  addAudit(session.email, "Товар обновлён", product.slug);
  return NextResponse.json({ ok: true, product });
}

const createSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().regex(/^[a-z0-9-]+$/).max(80),
  categorySlug: z.string().min(1),
  shortDescription: z.string().max(300).default(""),
  priceRub: z.number().int().min(1),
  onHand: z.number().int().min(0).default(0),
  sku: z.string().min(2).max(40)
});

export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Проверьте поля товара (slug — латиница и дефис)" }, { status: 400 });
  const store = getStore();
  if (store.products.some((p) => p.slug === parsed.data.slug)) {
    return NextResponse.json({ error: "Такой slug уже есть" }, { status: 409 });
  }
  const productId = randomUUID();
  const variantId = randomUUID();
  store.products.push({
    id: productId, slug: parsed.data.slug, name: parsed.data.name,
    categorySlug: parsed.data.categorySlug,
    shortDescription: parsed.data.shortDescription,
    description: parsed.data.shortDescription, composition: "Оленина",
    origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C",
    kcalPer100g: 135, proteinPer100g: 21, fatPer100g: 5.5, carbsPer100g: 0,
    variants: [{
      id: variantId, productId, label: "500 г", weightGrams: 500,
      priceRub: parsed.data.priceRub, sku: parsed.data.sku,
      onHand: 0, reserved: 0
    }]
  });
  if (parsed.data.onHand > 0) {
    store.receipt(variantId, parsed.data.onHand, "Начальный остаток");
  }
  addAudit(session.email, "Товар создан", parsed.data.slug);
  return NextResponse.json({ ok: true, productId }, { status: 201 });
}
