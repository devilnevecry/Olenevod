import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CITIES, calcColdChainShipping, formatPrice, type CityInfo } from "@venison/core";
import { getSettings, getStore } from "@/lib/store";
import { pageMetadata, citySlug } from "@/lib/seo";

export const dynamic = "force-dynamic";

function findBySlug(slug: string): CityInfo | undefined {
  let decoded = slug;
  try { decoded = decodeURIComponent(slug); } catch { /* keep raw */ }
  const normalized = citySlug(decoded);
  return CITIES.find((c) => citySlug(c.name) === normalized);
}

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: citySlug(c.name) }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city: slug } = await params;
  const city = findBySlug(slug);
  if (!city) return { title: "Город не найден" };
  return pageMetadata({
    title: `Купить оленину с доставкой в ${city.name} — термобокс −18 °C | ПСК «Оленевод»`,
    description: `Оленина из Воркуты с доставкой в ${city.name} (${city.region}): холодовая цепь −18 °C, срок ${city.etaMinDays}–${city.etaMaxDays} дн., бесплатная доставка от порога в магазине.`,
    path: `/delivery/${slug}`
  });
}

export default async function CityDeliveryPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params;
  const city = findBySlug(slug);
  if (!city) notFound();
  const s = getSettings();
  const points = getStore().activePickupPoints(city.name);
  const examples = [1000, 3000, 10000].map((weightGrams) =>
    calcColdChainShipping({ city, weightGrams, subtotalRub: 0, freeFromRub: s.freeShippingFromRub, boxRub: s.shippingBoxRub, perKgRub: s.shippingPerKgRub })
  );
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: "/" },
      { "@type": "ListItem", position: 2, name: "Доставка", item: "/delivery" },
      { "@type": "ListItem", position: 3, name: city.name }
    ]
  };
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <nav aria-label="Хлебные крошки" className="text-sm text-ink2">
        <Link href="/" className="inline-flex min-h-[44px] items-center hover:text-ink">Главная</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/delivery" className="inline-flex min-h-[44px] items-center hover:text-ink">Доставка</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="font-medium text-ink">{city.name}</span>
      </nav>
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">Оленина с доставкой в {city.name}</h1>
      <p className="prose-measure mt-4 leading-relaxed text-ink2">
        Отправляем из Воркуты в термобоксах с хладоэлементами (−18 °C). Город {city.name} — {city.region}, {city.district} округ,
        индекс {city.postalIndex}. Срок доставки: {city.etaMinDays}–{city.etaMaxDays} дн. Бесплатно при заказе от {formatPrice(s.freeShippingFromRub)}.
      </p>
      <div className="card mt-8 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-bgalt"><tr><th className="px-5 py-3">Вес заказа</th><th className="px-5 py-3">Срок</th><th className="px-5 py-3">Стоимость доставки</th></tr></thead>
          <tbody>
            {examples.map((q, i) => (
              <tr key={i} className="border-t border-line">
                <td className="tnum px-5 py-3">{[1, 3, 10][i]} кг</td>
                <td className="tnum px-5 py-3">{q.etaMinDays}–{q.etaMaxDays} дн.</td>
                <td className="tnum px-5 py-3">{formatPrice(q.priceRub)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {points.length > 0 ? (
        <section className="mt-10" aria-labelledby="city-points">
          <h2 id="city-points" className="text-2xl font-bold">Самовывоз в городе {city.name}</h2>
          <ul className="mt-4 space-y-3">
            {points.map((p) => <li key={p.id} className="card px-5 py-4"><strong>{p.name}</strong> — {p.address}</li>)}
          </ul>
        </section>
      ) : (
        <p className="mt-8 text-ink2">Пунктов самовывоза в городе {city.name} пока нет — доставим курьером в термобоксе или до терминала.</p>
      )}
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/catalog" className="btn btn-accent">Купить оленину</Link>
        <Link href="/delivery" className="btn btn-ghost">Все города доставки</Link>
      </div>
    </div>
  );
}
