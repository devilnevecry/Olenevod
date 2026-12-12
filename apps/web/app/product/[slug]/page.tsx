import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { ProductArt } from "@/components/Brandmark";
import { ProductInteractive } from "./ProductInteractive";
import { formatPrice, type Product } from "@venison/core";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStore().products.map((p) => ({ slug: p.slug }));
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

  return (
    <div className="mx-auto max-w-container px-4 py-12 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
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
            <ProductArt slug={product.slug} name={product.name} />
          </div>
          <p className="border-t border-line px-5 py-3 text-sm text-ink2">Иллюстрация товара. Фото новой партии добавим после фотосессии склада.</p>
        </div>
        <div>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{product.name}</h1>
          <p className="prose-measure mt-3 leading-relaxed text-ink2">{product.description}</p>
          <div className="mt-6">
            <ProductInteractive product={product as Product} />
          </div>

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
