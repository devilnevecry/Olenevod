import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { ProductArt } from "@/components/Brandmark";
import { getProductPhoto, photoKindLabel } from "@/lib/productImages";
import { ProductInteractive } from "./ProductInteractive";
import { formatPrice } from "@venison/core/pricing";
import { wholesalePriceRub } from "@venison/core/wholesale";
import type { Product } from "@venison/core/types";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStore().products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getStore().products.find((p) => p.slug === slug);
  if (!product) return { title: "Товар не найден" };
  const minPrice = Math.min(...product.variants.map((v) => v.priceRub));
  return pageMetadata({
    title: `${product.name} — купить оленину с доставкой | ПСК «Оленевод»`,
    description: `${product.shortDescription} Цена от ${minPrice} ₽, КБЖУ ${product.kcalPer100g} ккал / ${product.proteinPer100g} г белка на 100 г. Доставка в термобоксе −18 °C по России.`,
    path: `/product/${product.slug}`
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = getStore();
  const product = store.products.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = store.products.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    brand: { "@type": "Brand", name: "ПСК «Оленевод»" },
    image: getProductPhoto(product.slug, product.name)?.src ? `/demo/${product.slug}.jpg` : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "RUB",
      price: Math.min(...product.variants.map((v) => v.priceRub)),
      availability: product.variants.some((v) => v.onHand - v.reserved > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    },
    nutrition: {
      "@type": "NutritionInformation",
      calories: `${product.kcalPer100g} kcal`,
      proteinContent: `${product.proteinPer100g} g`,
      fatContent: `${product.fatPer100g} g`,
      carbohydrateContent: `${product.carbsPer100g} g`
    }
  };

  const breadcrumbsLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: "/" },
      { "@type": "ListItem", position: 2, name: "Каталог", item: "/catalog" },
      { "@type": "ListItem", position: 3, name: product.name }
    ]
  };
  const wholesaleSettings = getSettings();
  const photo = getProductPhoto(product.slug, product.name);
  return (
    <div className="mx-auto max-w-container px-4 py-12 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsLd) }} />
      <nav aria-label="Хлебные крошки" className="text-sm text-ink2">
        <Link href="/" className="inline-flex min-h-[44px] items-center hover:text-ink">Главная</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/catalog" className="inline-flex min-h-[44px] items-center hover:text-ink">Каталог</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="font-medium text-ink">{product.name}</span>
      </nav>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="aspect-[400/260]">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover" />
            ) : (
              <ProductArt slug={product.slug} name={product.name} />
            )}
          </div>
          <p className="border-t border-line px-5 py-3 text-sm text-ink2">
            {photo
              ? `Фото: ${photoKindLabel(photo.kind)}. Внешний вид партии может отличаться; вес, состав и сроки — в характеристиках ниже.`
              : "Иллюстрация товара. Живое фото этой позиции добавим в ближайшую съёмку склада."}
          </p>
        </div>
        <div>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{product.name}</h1>
          <p className="prose-measure mt-3 leading-relaxed text-ink2">{product.description}</p>
          <div className="mt-6">
            <ProductInteractive product={product as Product} />
          </div>
          <p className="tnum mt-4 rounded-xl bg-bgalt px-4 py-3 text-sm">
            Для ресторанов оптом от {wholesaleSettings.wholesaleMinKg} кг: <strong>от {formatPrice(wholesalePriceRub(Math.min(...product.variants.map((v) => v.priceRub)), wholesaleSettings.wholesaleMinKg, { minKg: wholesaleSettings.wholesaleMinKg, tier1Percent: wholesaleSettings.wholesaleTier1Percent, tier2Percent: wholesaleSettings.wholesaleTier2Percent, tier3Percent: wholesaleSettings.wholesaleTier3Percent }))}</strong> <span className="text-ink2">(−{wholesaleSettings.wholesaleTier1Percent}%)</span>{" "}
            <Link href="/horeca" className="font-semibold text-accent hover:underline">HoReCa и счёт</Link>
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {[
              ["Калории", `${product.kcalPer100g} ккал`],
              ["Белок", `${product.proteinPer100g} г`],
              ["Жир", `${product.fatPer100g} г`],
              ["Углеводы", `${product.carbsPer100g} г`]
            ].map(([k, v]) => (
              <div key={k} className="card bg-bgalt px-4 py-3 text-center">
                <dt className="text-ink2">{k}</dt>
                <dd className="tnum mt-1 text-base font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-ink2">Значения КБЖУ — на 100 г продукта.</p>

          <dl className="mt-6 space-y-3 text-[15px]">
            <div className="flex gap-3"><dt className="w-36 shrink-0 font-semibold">Состав</dt><dd>{product.composition}</dd></div>
            <div className="flex gap-3"><dt className="w-36 shrink-0 font-semibold">Происхождение</dt><dd>{product.origin}</dd></div>
            <div className="flex gap-3"><dt className="w-36 shrink-0 font-semibold">Срок годности</dt><dd>{product.shelfLifeDays} дн.</dd></div>
            <div className="flex gap-3"><dt className="w-36 shrink-0 font-semibold">Хранение</dt><dd>{product.storageTemp}</dd></div>
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-bold md:text-3xl">Похожие товары</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <p className="tnum mt-6 text-sm text-ink2">Базовая цена от {formatPrice(Math.min(...product.variants.map((v) => v.priceRub)))} ₽</p>
        </section>
      )}
    </div>
  );
}
