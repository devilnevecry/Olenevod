import Link from "next/link";
import { formatPrice } from "@venison/core/pricing";
import { wholesalePriceRub } from "@venison/core/wholesale";
import type { Product } from "@venison/core/types";
import { QuickAdd } from "./QuickAdd";
import { ProductArt } from "./Brandmark";
import { getProductPhoto } from "@/lib/productImages";

export function ProductCard({ product, b2b = false }: { product: Product; b2b?: boolean }) {
  const photo = getProductPhoto(product.slug, product.name);
  const variant = product.variants[0];
  const available = product.variants.reduce((s, v) => s + (v.onHand - v.reserved), 0);
  const minPrice = Math.min(...product.variants.map((v) => v.priceRub));
  return (
    <article className="card group flex flex-col overflow-hidden">
      <Link href={`/product/${product.slug}`} className="block" aria-label={`${product.name} — подробнее`}>
        <div className="aspect-[400/260] overflow-hidden">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <ProductArt slug={product.slug} name={product.name} />
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="text-[17px] font-semibold leading-snug">
          <Link href={`/product/${product.slug}`} className="flex min-h-[44px] items-center hover:text-accent">{product.name}</Link>
        </h3>
        <p className="mt-1 text-sm text-ink2">{product.shortDescription}</p>
        <p className="mt-3 text-xs text-ink2 tnum">Белок {product.proteinPer100g} г · {product.kcalPer100g} ккал / 100 г</p>
        {b2b && (
          <p className="tnum mt-3 rounded-xl bg-bgalt px-3 py-2 text-sm">
            Оптом от 15 кг: <strong>{formatPrice(wholesalePriceRub(minPrice, 15))}</strong> <span className="text-ink2">(−12% от розницы)</span>{" "}
            <a href="/horeca" className="font-semibold text-accent hover:underline">для ресторанов</a>
          </p>
        )}
        <div className="mt-auto flex items-end justify-between pt-4">
          <p className="tnum">
            {product.variants.length > 1 && <span className="mr-1 text-sm text-ink2">от</span>}
            <span className="text-lg font-bold">{formatPrice(minPrice)}</span>
            {variant?.oldPriceRub && <span className="ml-2 text-sm text-ink2 line-through">{formatPrice(variant.oldPriceRub)}</span>}
          </p>
          <span className={available > 0 ? "text-sm font-medium text-success" : "text-sm font-medium text-accent"}>
            {available > 0 ? `В наличии: ${available} шт.` : "Нет в наличии"}
          </span>
        </div>
        {variant && (
          <QuickAdd item={{
            variantId: variant.id,
            productSlug: product.slug,
            productName: product.name,
            label: variant.label,
            sku: variant.sku,
            unitPriceRub: variant.priceRub,
            weightGrams: variant.weightGrams,
            maxStock: Math.max(0, variant.onHand - variant.reserved)
          }} />
        )}
      </div>
    </article>
  );
}
