import type { Metadata } from "next";
import Link from "next/link";
import { Snowflake, Truck, MapPin } from "lucide-react";
import { CITIES, calcColdChainShipping, formatPrice, LEGAL_PAGES, renderLegalBody, TOP_CITY_NAMES } from "@venison/core";
import { getSettings, getStore } from "@/lib/store";
import { pageMetadata, citySlug } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Доставка оленины по России в термобоксах −18 °C | ПСК «Оленевод»",
    description: "Холодовая цепь −18 °C из Воркуты по всей России: сроки и стоимость зависят от города и веса. Самовывоз в Воркуте — Центральная площадь, Ленина 49, производство.",
    path: "/delivery"
  });
}

export default function DeliveryPage() {
  const s = getSettings();
  const points = getStore().activePickupPoints();
  const top = CITIES.filter((c) => TOP_CITY_NAMES.includes(c.name));
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="text-3xl font-bold md:text-4xl">Доставка оленины по всей России</h1>
      <p className="prose-measure mt-4 leading-relaxed text-ink2">
        Отправляем из Воркуты в термобоксах с хладоэлементами: температура внутри — около −18 °C весь срок транзита.
        Стоимость считается автоматически при оформлении — по городу и весу заказа, бесплатно от {formatPrice(s.freeShippingFromRub)}.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="card p-6">
          <Snowflake size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">Холодовая цепь −18 °C</h2>
          <p className="mt-2 text-ink2">Шоковая заморозка, термобокс и запас хладоэлементов под срок вашего города с двойным запасом.</p>
        </div>
        <div className="card p-6">
          <Truck size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">Курьер и терминалы</h2>
          <p className="mt-2 text-ink2">Доставка в 150+ городов: срок от 1 дня (Воркута и Коми) до 14 дней на Дальний Восток.</p>
        </div>
        <div className="card p-6">
          <MapPin size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">Самовывоз в Воркуте</h2>
          <ul className="mt-2 space-y-1 text-ink2">
            {points.map((p) => <li key={p.id}>{p.address}</li>)}
          </ul>
        </div>
      </div>

      <h2 className="mt-16 text-2xl font-bold">Сроки и пример цены (заказ ~3 кг)</h2>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-bgalt"><tr><th className="px-5 py-3">Город</th><th className="px-5 py-3">Срок</th><th className="px-5 py-3">Пример стоимости</th><th className="px-5 py-3">Подробнее</th></tr></thead>
          <tbody>
            {top.map((c) => {
              const q = calcColdChainShipping({ city: c, weightGrams: 3000, subtotalRub: 0, freeFromRub: s.freeShippingFromRub, boxRub: s.shippingBoxRub, perKgRub: s.shippingPerKgRub });
              return (
                <tr key={c.name} className="border-t border-line">
                  <td className="px-5 py-3 font-medium">{c.name} <span className="text-ink2">({c.region})</span></td>
                  <td className="tnum px-5 py-3">{c.etaMinDays}–{c.etaMaxDays} дн.</td>
                  <td className="tnum px-5 py-3">{formatPrice(q.priceRub)}</td>
                  <td className="px-5 py-3"><Link href={`/delivery/${citySlug(c.name)}`} className="inline-flex min-h-[44px] items-center font-semibold text-accent hover:underline">Доставка в город</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-6 text-sm"><Link href="/catalog" className="font-semibold text-accent hover:underline">Смотреть каталог</Link> · <Link href="/offer" className="font-semibold text-accent hover:underline">Условия оферты и возврата</Link></p>

      <section className="mt-16" aria-labelledby="delivery-legal">
        <h2 id="delivery-legal" className="text-2xl font-bold">Условия доставки, холодовой цепи, оплаты и возврата</h2>
        <p className="mt-2 inline-block rounded-full bg-bgalt px-4 py-2 text-sm font-medium text-accent">Шаблон — проверьте у юриста перед публикацией</p>
        <div className="prose-measure mt-6 space-y-4 leading-relaxed text-ink2">
          {renderLegalBody(LEGAL_PAGES.delivery.body, s).split(/\n\n+/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      </section>
    </div>
  );
}
