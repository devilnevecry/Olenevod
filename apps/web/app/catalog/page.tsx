import Link from "next/link";
import { Search } from "lucide-react";
import { getStore, CATEGORIES } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { formatPrice } from "@venison/core/pricing";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CATEGORIES as CATS } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  const cat = CATS.find((c) => c.slug === sp.category);
  return pageMetadata({
    title: cat ? `${cat.name} — купить оленину с доставкой по России | ПСК «Оленевод»` : "Каталог оленины с доставкой по России | ПСК «Оленевод»",
    description: cat
      ? `${cat.name}: ${cat.description}. Оленина из Воркуты в термобоксах −18 °C по всей России, КБЖУ на каждый товар.`
      : "Стейки, фарш, колбасы и деликатесы из оленины ПСК «Оленевод» (Воркута) с доставкой по России в термобоксах −18 °C.",
    path: cat ? `/catalog?category=${cat.slug}` : "/catalog"
  });
}

const PAGE_SIZE = 9;

export default async function CatalogPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; maxPrice?: string; inStock?: string; page?: string; b2b?: string }>;
}) {
  const sp = await searchParams;
  const store = getStore();
  let products = [...store.products];

  if (sp.category) products = products.filter((p) => p.categorySlug === sp.category);
  if (sp.q) {
    const q = sp.q.toLowerCase();
    products = products.filter((p) => `${p.name} ${p.shortDescription} ${p.composition}`.toLowerCase().includes(q));
  }
  const maxPrice = sp.maxPrice !== undefined && sp.maxPrice !== "" ? Number(sp.maxPrice) : undefined;
  if (maxPrice !== undefined && !Number.isNaN(maxPrice)) products = products.filter((p) => Math.min(...p.variants.map((v) => v.priceRub)) <= maxPrice);
  if (sp.inStock) products = products.filter((p) => p.variants.some((v) => v.onHand - v.reserved > 0));

  switch (sp.sort) {
    case "price-asc": products.sort((a, b) => Math.min(...a.variants.map((v) => v.priceRub)) - Math.min(...b.variants.map((v) => v.priceRub))); break;
    case "price-desc": products.sort((a, b) => Math.max(...b.variants.map((v) => v.priceRub)) - Math.max(...a.variants.map((v) => v.priceRub))); break;
    case "kcal": products.sort((a, b) => a.kcalPer100g - b.kcalPer100g); break;
    default: products.sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false));
  }

  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const pageProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const maxCatalogPrice = Math.max(...store.products.flatMap((p) => p.variants.map((v) => v.priceRub)));

  function b2bToggleHref(b2b: boolean): string {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (sp.category) params.set("category", sp.category);
    if (sp.sort) params.set("sort", sp.sort);
    if (sp.maxPrice) params.set("maxPrice", sp.maxPrice);
    if (sp.inStock) params.set("inStock", sp.inStock);
    if (b2b) params.set("b2b", "1");
    const qs = params.toString();
    return qs ? `/catalog?${qs}` : "/catalog";
  }

  function pageHref(p: number): string {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (sp.category) params.set("category", sp.category);
    if (sp.sort) params.set("sort", sp.sort);
    if (sp.maxPrice) params.set("maxPrice", sp.maxPrice);
    if (sp.inStock) params.set("inStock", sp.inStock);
    params.set("page", String(p));
    return `/catalog?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="text-3xl font-bold md:text-4xl">Каталог оленины</h1>
      <p className="prose-measure mt-3 text-ink2">Замороженные отрубы хранятся при −18 °C, деликатесы — при 0…+8 °C. Срок и температура указаны в каждой карточке.</p>

      <form method="get" action="/catalog" className="card mt-8 grid gap-4 p-5 md:grid-cols-[1fr_200px_200px_auto] md:items-end" role="search">
        <div>
          <label htmlFor="q" className="field-label">Поиск</label>
          <div className="relative">
            <Search size={18} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink2" />
            <input id="q" name="q" type="search" defaultValue={sp.q ?? ""} placeholder="стейк, фарш, джерки…" className="input pl-10" />
          </div>
        </div>
        <div>
          <label htmlFor="category" className="field-label">Категория</label>
          <select id="category" name="category" defaultValue={sp.category ?? ""} className="input">
            <option value="">Все категории</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sort" className="field-label">Сортировка</label>
          <select id="sort" name="sort" defaultValue={sp.sort ?? ""} className="input">
            <option value="">Сначала популярные</option>
            <option value="price-asc">Сначала дешевле</option>
            <option value="price-desc">Сначала дороже</option>
            <option value="kcal">Сначала менее калорийные</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="inStock" value="1" defaultChecked={Boolean(sp.inStock)} className="h-6 w-6 shrink-0 accent-[#9B2D3A]" />
            Только в наличии
          </label>
          <button type="submit" className="btn btn-accent">Показать</button>
        </div>
        {maxCatalogPrice > 0 && (
          <div className="md:col-span-4">
            <label htmlFor="maxPrice" className="field-label">Цена до, ₽ — сейчас максимум в каталоге {formatPrice(maxCatalogPrice)}</label>
            <input id="maxPrice" name="maxPrice" type="number" min={0} step={100} defaultValue={sp.maxPrice ?? ""} placeholder="например, 3000" className="input max-w-[240px]" />
          </div>
        )}
      </form>

      <div className="mt-8 flex flex-wrap items-center gap-2" aria-label="Режим цен">
        <Link href={b2bToggleHref(false)} aria-current={sp.b2b !== "1" ? "true" : undefined} className={`inline-flex min-h-[44px] items-center rounded-full border px-5 font-semibold ${sp.b2b !== "1" ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-ink"}`}>Розница</Link>
        <Link href={b2bToggleHref(true)} aria-current={sp.b2b === "1" ? "true" : undefined} className={`inline-flex min-h-[44px] items-center rounded-full border px-5 font-semibold ${sp.b2b === "1" ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-ink"}`}>Опт для HoReCa · от 15 кг −12%</Link>
        <span className="text-sm text-ink2">В оптовом режиме цены со скидкой для ресторанов и закупщиков.</span>
      </div>

      <p className="tnum mt-6 text-sm text-ink2" aria-live="polite">Найдено товаров: {products.length}</p>

      {pageProducts.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          <p className="text-lg font-semibold">Ничего не нашлось</p>
          <p className="mt-2 text-ink2">Попробуйте смягчить фильтры или оставить заявку на товар в карточке.</p>
          <Link href="/catalog" className="btn btn-ghost mt-5">Сбросить фильтры</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pageProducts.map((p) => <ProductCard key={p.id} product={p} b2b={sp.b2b === "1"} />)}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Страницы каталога">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={pageHref(p)} aria-current={p === page ? "page" : undefined}
              className={`tnum flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border font-semibold ${p === page ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-ink"}`}>
              {p}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
