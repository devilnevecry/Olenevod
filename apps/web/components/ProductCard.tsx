import Link from "next/link";
import { formatPrice } from "@venison/core/pricing";
import { wholesalePriceRub } from "@venison/core/wholesale";
import type { Product } from "@venison/core/types";
import { QuickAdd } from "./QuickAdd";
import { ProductArt } from "./Brandmark";
import { getProductPhoto } from "@/lib/productImages";
import { getSettings } from "@/lib/store";

export function stockTier(available: number, lowThreshold: number) {
  if (available <= 0) return { label: "Нет в наличии", dot: "#9B2D3A", badge: "bg-[#F7E8EA] text-accent" };
  if (available <= lowThreshold) return { label: `Осталось мало: ${available} шт.`, dot: "#9B2D3A", badge: "bg-[#F7E8EA] text-accent" };
  if (available <= 9) return { label: `В наличии: ${available} шт.`, dot: "#B7791F", badge: "bg-[#FBF3E2] text-[#8A5A12]" };
  return { label: `В наличии: ${available} шт.`, dot: "#2F7D57", badge: "bg-[#EAF3EE] text-success" };
}

export function ProductCard({ product, b2b = false }: { product: Product; b2b?: boolean }) {
  const photo = getProductPhoto(product.slug, product.name);
  const variant = product.variants[0];
  const available = product.variants.reduce((s, v) => s + (v.onHand - v.reserved), 0);
  const tier = stockTier(available, getSettings().lowStockThreshold);
  const minPrice = Math.min(...product.variants.map((v) => v.priceRub));
  return (
    <article className="card group flex flex-col overflow-hidden">
      <Link href={`/product/${product.slug}`} className="block" aria-label={`${product.name} — подробнее`}>
        <div className="aspect-[400/260] overflow-hidden">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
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
        <div className="mt-auto pt-4">
          <p className="tnum">
            {product.variants.length > 1 && <span className="mr-1 text-sm text-ink2">от</span>}
            <span className="text-lg font-bold">{formatPrice(minPrice)}</span>
            {variant?.oldPriceRub && <span className="ml-2 text-sm text-ink2 line-through">{formatPrice(variant.oldPriceRub)}</span>}
          </p>
          <p className="mt-2">
            <span className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold ${tier.badge}`} role="status">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: tier.dot }} />
              {tier.label}
            </span>
          </p>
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
