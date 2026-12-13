import type { Metadata } from "next";
import { MapPin, Phone, Mail, User } from "lucide-react";
import { getSettings, getStore } from "@/lib/store";
import { SocialBlock } from "@/components/SocialBlock";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Контакты ПСК «Оленевод» — оленина из Воркуты",
    description: "ПСК «Оленевод»: ИНН 1103011461, производство и офис в Воркуте, пункты выдачи, телефон и почта для заказов оленины с доставкой по России.",
    path: "/contacts"
  });
}

export default function ContactsPage() {
  const s = getSettings();
  const points = getStore().activePickupPoints();
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="text-3xl font-bold md:text-4xl">Контакты</h1>
      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2">
        <section className="card p-6" aria-labelledby="contacts-seller">
          <h2 id="contacts-seller" className="text-xl font-bold">{s.legalName}</h2>
          <dl className="mt-4 space-y-3 text-[15px]">
            <div className="flex gap-3"><dt className="flex w-32 shrink-0 items-center gap-2 font-semibold"><MapPin size={17} strokeWidth={1.5} aria-hidden />Адрес</dt><dd>{s.address}</dd></div>
            <div className="flex gap-3"><dt className="flex w-32 shrink-0 items-center gap-2 font-semibold"><Phone size={17} strokeWidth={1.5} aria-hidden />Телефон</dt><dd><a className="inline-flex min-h-[44px] items-center text-accent hover:underline" href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a></dd></div>
            <div className="flex gap-3"><dt className="flex w-32 shrink-0 items-center gap-2 font-semibold"><Mail size={17} strokeWidth={1.5} aria-hidden />Почта</dt><dd><a className="inline-flex min-h-[44px] items-center text-accent hover:underline" href={`mailto:${s.email}`}>{s.email}</a></dd></div>
            <div className="flex gap-3"><dt className="flex w-32 shrink-0 items-center gap-2 font-semibold"><User size={17} strokeWidth={1.5} aria-hidden />Руководитель</dt><dd>{s.chairman}</dd></div>
            <p className="tnum pt-2 text-sm text-ink2">ИНН {s.inn} · ОГРН {s.ogrn} · КПП {s.kpp} · ОКПО {s.okpo}</p>
          </dl>
        </section>
        <section className="card p-6" aria-labelledby="contacts-points">
          <h2 id="contacts-points" className="text-xl font-bold">Пункты выдачи в Воркуте</h2>
          <ul className="mt-4 space-y-4">
            {points.map((p) => (
              <li key={p.id} className="border-b border-line pb-3 last:border-b-0">
                <p className="font-semibold">{p.name}</p>
                <p className="text-ink2">{p.address}</p>
                {p.note && <p className="text-sm text-ink2">{p.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="mt-16" aria-label="Соцсети">
        <SocialBlock />
      </section>
    </div>
  );
}
