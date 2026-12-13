import type { Metadata } from "next";
import { FileCheck2, Truck, ShieldCheck } from "lucide-react";
import { getSettings } from "@/lib/store";
import { TOP_CITY_NAMES } from "@venison/core/cities";
import { pageMetadata } from "@/lib/seo";
import { HorecaForm } from "./HorecaForm";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Оленина оптом для ресторанов | HoReCa от ПСК «Оленевод»",
    description: "Оптовая оленина для ресторанов и HoReCa от 15 кг: скидки −12…−25%, ВСД ФГИС «Меркурий», декларации ЕАЭС, договор и УПД. Мгновенный счёт по заявке.",
    path: "/horeca"
  });
}

export default function HorecaPage() {
  const s = getSettings();
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">B2B · HoReCa</p>
      <h1 className="mt-2 max-w-[26ch] text-3xl font-bold leading-tight md:text-5xl">Для ресторанов, шеф-поваров и оптовых закупщиков</h1>
      <p className="prose-measure mt-4 leading-relaxed text-ink2">
        Оленина собственного производства ПСК «Оленевод» (Воркута) оптом от {s.wholesaleMinKg} кг: стабильные поставки,
        ветеринарное сопровождение и документы для вашей бухгалтерии. Города поставок — от Воркуты до Дальнего Востока
        ({TOP_CITY_NAMES.slice(0, 6).join(", ")} и далее по всей России в термобоксах −18 °C).
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <div className="card p-6">
          <ShieldCheck size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">ФГИС «Меркурий» и декларации</h2>
          <p className="mt-2 text-ink2">Каждая партия — с ветеринарно-сопроводительными документами. Декларации соответствия ЕАЭС предоставим по запросу.</p>
        </div>
        <div className="card p-6">
          <FileCheck2 size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">Договор и УПД</h2>
          <p className="mt-2 text-ink2">Договор поставки, счета на оплату, УПД / ТОРГ-12 и полный пакет закрывающих документов.</p>
        </div>
        <div className="card p-6">
          <Truck size={26} strokeWidth={1.5} aria-hidden className="text-accent" />
          <h2 className="mt-3 text-lg font-semibold">Холодовая цепь −18 °C</h2>
          <p className="mt-2 text-ink2">Термобоксы с хладоэлементами под срок вашего города. Доставка по России ТК и самовывоз в Воркуте.</p>
        </div>
      </div>

      <section className="mt-14" aria-labelledby="horeca-tiers">
        <h2 id="horeca-tiers" className="text-2xl font-bold md:text-3xl">Оптовые тарифы</h2>
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-bgalt"><tr><th className="px-5 py-3">Объём заказа</th><th className="px-5 py-3">Скидка от розницы</th><th className="px-5 py-3">Условия</th></tr></thead>
            <tbody className="tnum">
              <tr className="border-t border-line"><td className="px-5 py-3 font-semibold">{s.wholesaleMinKg}–49 кг</td><td className="px-5 py-3">−{s.wholesaleTier1Percent}%</td><td className="px-5 py-3">Счёт по заявке, ВСД «Меркурий»</td></tr>
              <tr className="border-t border-line"><td className="px-5 py-3 font-semibold">50–149 кг</td><td className="px-5 py-3">−{s.wholesaleTier2Percent}%</td><td className="px-5 py-3">Договор поставки, приоритет отгрузки</td></tr>
              <tr className="border-t border-line"><td className="px-5 py-3 font-semibold">150+ кг</td><td className="px-5 py-3">−{s.wholesaleTier3Percent}%</td><td className="px-5 py-3">Индивидуальный контракт и график поставок</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-ink2">Скидка применяется к суммарному весу заказа: например, стейк-медальон 400 г оптом дешевле на {s.wholesaleTier1Percent}% уже с {s.wholesaleMinKg} кг. Точную цену по выбранным отрубам подтвердит менеджер и выставит счёт.</p>
      </section>

      <section className="mt-14" aria-labelledby="horeca-form-title">
        <h2 id="horeca-form-title" className="text-2xl font-bold md:text-3xl">Заявка и счёт за минуту</h2>
        <p className="prose-measure mt-3 text-ink2">Заполните форму — заявка сразу попадёт менеджеру в Telegram, а предварительный счёт можно скачать автоматически.</p>
        <div className="mt-6">
          <HorecaForm />
        </div>
      </section>
    </div>
  );
}
