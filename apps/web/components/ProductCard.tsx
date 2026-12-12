import Link from "next/link";
import { formatPrice, type Product } from "@venison/core";
import { ProductArt } from "./Brandmark";

export function ProductCard({ product }: { product: Product }) {
  const variant = product.variants[0];
  const available = product.variants.reduce((s, v) => s + (v.onHand - v.reserved), 0);
  const minPrice = Math.min(...product.variants.map((v) => v.priceRub));
  return (
    <article className="card group flex flex-col overflow-hidden">
      <Link href={`/product/${product.slug}`} className="block" aria-label={`${product.name} — подробнее`}>
        <div className="aspect-[400/260] overflow-hidden">
          <ProductArt slug={product.slug} name={product.name} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="text-[17px] font-semibold leading-snug">
          <Link href={`/product/${product.slug}`} className="flex min-h-[44px] items-center hover:text-accent">{product.name}</Link>
        </h3>
        <p className="mt-1 text-sm text-ink2">{product.shortDescription}</p>
        <p className="mt-3 text-xs text-ink2 tnum">Белок {product.proteinPer100g} г · {product.kcalPer100g} ккал / 100 г</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <p className="tnum">
            {product.variants.length > 1 && <span className="mr-1 text-sm text-ink2">от</span>}
            <span className="text-lg font-bold">{formatPrice(minPrice)}</span>
            {variant?.oldPriceRub && <span className="ml-2 text-sm text-ink2 line-through">{formatPrice(variant.oldPriceRub)}</span>}
          </p>
          <span className={available > 0 ? "text-sm font-medium text-success" : "text-sm font-medium text-accent"}>
            {available > 0 ? "В наличии" : "Нет в наличии"}
          </span>
        </div>
      </div>
    </article>
  );
}
