import Link from "next/link";
import { ArrowRight, Snowflake, Star, Thermometer, Truck } from "lucide-react";
import { getStore, getSettings, CATEGORIES, FAQ_ITEMS, REVIEWS } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { Brandmark } from "@/components/Brandmark";
import { Reveal } from "@/components/Reveal";
import { SocialBlock } from "@/components/SocialBlock";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const store = getStore();
  const popular = store.products.filter((p) => p.popular).slice(0, 8);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "Оленевод",
    description: "Магазин оленины с доставкой по России",
    currenciesAccepted: "RUB"
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer }
        }))
      }) }} />
      {getSettings().localPilot && (
        <p className="bg-accent px-4 py-2.5 text-center text-sm font-medium text-white" role="status">
          Пилотный запуск: пока продаём и выдаём заказы только в Воркуте — самовывоз и курьер по городу.
        </p>
      )}

      {/* Hero */}
      <section className="bg-dark text-white">
        <div className="mx-auto grid max-w-container items-center gap-10 px-4 py-20 md:grid-cols-2 md:py-32">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm text-white/85">
              <Snowflake size={16} strokeWidth={1.5} aria-hidden /> Заморозка −18 °C · термобоксы по всей России
            </p>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight md:text-6xl">Оленина из тундры —<br />к вашей кухне</h1>
            <p className="prose-measure mt-5 text-lg leading-relaxed text-white/75">
              Стейки, фарш и деликатесы из северного оленя. Постное мясо с КБЖУ на каждый товар,
              без лишней воды и добавок в составе.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/catalog" className="btn btn-accent">Смотреть каталог <ArrowRight size={18} strokeWidth={1.5} aria-hidden /></Link>
              <Link href="#story" className="btn border border-white/35 text-white hover:border-white">От тундры до кухни</Link>
            </div>
            <dl className="tnum mt-12 grid grid-cols-3 gap-6 text-sm">
              <div><dt className="text-white/60">Белок</dt><dd className="mt-1 text-xl font-bold">20–22 г / 100 г</dd></div>
              <div><dt className="text-white/60">Жир</dt><dd className="mt-1 text-xl font-bold">5–6 г / 100 г</dd></div>
              <div><dt className="text-white/60">Доставка</dt><dd className="mt-1 text-xl font-bold">1–7 дней</dd></div>
            </dl>
          </div>
          <div className="hidden justify-center md:flex" aria-hidden="true">
            <div className="flex h-80 w-80 items-center justify-center rounded-full border border-white/15 bg-white/5">
              <Brandmark size={170} tone="light" />
            </div>
          </div>
        </div>
      </section>

      {/* Story */}
      <section id="story" className="scroll-mt-20">
        <div className="mx-auto grid max-w-container gap-12 px-4 py-28 md:grid-cols-[1fr_1.2fr] md:py-40">
          <div className="md:sticky md:top-24 md:self-start">
            <h2 className="text-3xl font-bold leading-tight md:text-5xl">От тундры<br />до вашей кухни</h2>
            <p className="prose-measure mt-4 text-ink2">Четыре этапа — от стойбища до вашего стола. Ни посредников-складов с перепадами температуры, ни повторных заморозок.</p>
          </div>
          <ol className="space-y-0">
            {[
              { n: "01", t: "Стойбище и отбор", d: "Закупаем у оленеводческих хозяйств Ямала и Ненецкого округа. Только здоровые животные, убой и разделка — по ветеринарным требованиям." },
              { n: "02", t: "Быстрая заморозка", d: "Порционная нарезка и шоковая заморозка при −35 °C в первые часы. Такая заморозка сохраняет структуру волокон и вкус." },
              { n: "03", t: "Термобоксы и хладагенты", d: "Отправляем в термобоксах с хладагентами: запас холода рассчитан с запасом на ваш регион. Температура внутри — не выше −12 °C в пути." },
              { n: "04", t: "Ваша кухня", d: "Размораживайте в холодильнике 8–12 часов, жарьте стейки по 2–3 минуты с каждой стороны. Розовая середина у оленины — норма, а не недожарка." }
            ].map((step) => (
              <li key={step.n} className="flex gap-6 border-t border-line py-10 first:border-t-0 first:pt-0">
                <span className="tnum text-lg font-bold text-accent">{step.n}</span>
                <div>
                  <h3 className="text-xl font-semibold">{step.t}</h3>
                  <p className="prose-measure mt-2 leading-relaxed text-ink2">{step.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-bgalt">
        <div className="mx-auto max-w-container px-4 py-28 md:py-36">
          <h2 className="text-3xl font-bold md:text-4xl">Категории</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/catalog?category=${c.slug}`} className="card group p-6 transition-colors hover:border-ink">
                <h3 className="font-semibold group-hover:text-accent">{c.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink2">{c.description}</p>
                <p className="tnum mt-4 text-sm font-medium text-accent">
                  {store.products.filter((p) => p.categorySlug === c.slug).length} товаров
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular */}
      <section>
        <div className="mx-auto max-w-container px-4 py-28 md:py-36">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-3xl font-bold md:text-4xl">Популярное</h2>
            <Link href="/catalog" className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent hover:text-accenthover">Весь каталог <ArrowRight size={18} strokeWidth={1.5} aria-hidden /></Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Cold chain */}
      <section className="bg-dark text-white">
        <div className="mx-auto max-w-container px-4 py-28 md:py-36">
          <Reveal>
            <h2 className="max-w-[22ch] text-3xl font-bold leading-tight md:text-5xl">Холодовая цепь без разрывов</h2>
            <p className="prose-measure mt-5 leading-relaxed text-white/75">
              Температура мяса контролируется на каждом этапе: от шоковой заморозки до термобокса у вашей двери.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              { icon: <Snowflake size={26} strokeWidth={1.5} aria-hidden />, t: "Шоковая заморозка −35 °C", d: "Мелкие кристаллы льда не разрушают волокна — после разморозки мясо не теряет сок." },
              { icon: <Thermometer size={26} strokeWidth={1.5} aria-hidden />, t: "Не выше −12 °C в пути", d: "Термобокс и хладагенты с запасом: срок годности в пути заложен с двукратным запасом." },
              { icon: <Truck size={26} strokeWidth={1.5} aria-hidden />, t: "Проверка при получении", d: "Пришло тёплым — напишите нам в день доставки: заменим товар или вернём деньги." }
            ].map((b) => (
              <div key={b.t} className="border-t border-white/20 pt-6">
                <p className="text-white/85">{b.icon}</p>
                <h3 className="mt-4 text-xl font-semibold">{b.t}</h3>
                <p className="mt-2 leading-relaxed text-white/70">{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KBJU quality */}
      <section>
        <div className="mx-auto grid max-w-container items-start gap-12 px-4 py-28 md:grid-cols-2 md:py-36">
          <div>
            <h2 className="text-3xl font-bold leading-tight md:text-4xl">Постное мясо, честные цифры</h2>
            <p className="prose-measure mt-4 leading-relaxed text-ink2">
              Оленина — одно из самых постных красных мясел: белка больше, чем в говядине, а жира вдвое меньше.
              КБЖУ каждого товара — на карточке, состав — без «улучшителей» и лишней воды.
            </p>
            <Link href="/catalog?category=steaks" className="btn btn-dark mt-8">Стейки и вырезка</Link>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-bgalt">
                <tr><th className="px-5 py-3 font-semibold">На 100 г</th><th className="px-5 py-3 font-semibold">Оленина</th><th className="px-5 py-3 font-semibold">Говядина</th></tr>
              </thead>
              <tbody className="tnum">
                <tr className="border-t border-line"><td className="px-5 py-3">Калории</td><td className="px-5 py-3 font-semibold">130–140 ккал</td><td className="px-5 py-3">185–250 ккал</td></tr>
                <tr className="border-t border-line"><td className="px-5 py-3">Белок</td><td className="px-5 py-3 font-semibold">20–22 г</td><td className="px-5 py-3">19–21 г</td></tr>
                <tr className="border-t border-line"><td className="px-5 py-3">Жир</td><td className="px-5 py-3 font-semibold">5–6 г</td><td className="px-5 py-3">12–18 г</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-bgalt">
        <div className="mx-auto max-w-container px-4 py-28 md:py-36">
          <h2 className="text-3xl font-bold md:text-4xl">Отзывы покупателей</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {REVIEWS.map((r) => (
              <figure key={r.id} className="card p-6">
                <p className="flex gap-0.5 text-accent" role="img" aria-label={`Оценка ${r.rating} из 5`}>{Array.from({ length: 5 }, (_, i) => (<Star key={i} size={17} strokeWidth={1.5} aria-hidden className={i < r.rating ? "fill-accent" : "text-line"} />))}</p>
                <blockquote className="mt-3 leading-relaxed">«{r.text}»</blockquote>
                <figcaption className="mt-4 text-sm font-medium text-ink2">{r.author}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-container px-4 py-28 md:py-36">
          <h2 className="text-3xl font-bold md:text-4xl">Частые вопросы</h2>
          <div className="prose-measure mt-10">
            {FAQ_ITEMS.map((f) => (
              <details key={f.id} className="border-t border-line py-5 last:border-b">
                <summary className="flex min-h-[44px] cursor-pointer items-center text-lg font-semibold">{f.question}</summary>
                <p className="mt-2 leading-relaxed text-ink2">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Socials (RU platforms only) */}
      <section className="bg-bgalt">
        <div className="mx-auto max-w-container px-4 py-24 md:py-32">
          <SocialBlock />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-dark text-white">
        <div className="mx-auto max-w-container px-4 py-24 text-center md:py-32">
          <h2 className="mx-auto max-w-[24ch] text-3xl font-bold leading-tight md:text-5xl">Попробуйте оленину один раз — и вернётесь за второй</h2>
          <p className="mx-auto mt-4 max-w-[55ch] text-white/70">Первый заказ от 5 000 ₽ — скидка 500 ₽ по промокоду FIRST500.</p>
          <Link href="/catalog" className="btn btn-accent mt-8">Выбрать мясо</Link>
        </div>
      </section>
    </>
  );
}
