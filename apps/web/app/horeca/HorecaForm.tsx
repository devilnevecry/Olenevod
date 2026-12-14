"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { FileText, Send, ShieldCheck } from "lucide-react";
import { CITIES } from "@venison/core/cities";

interface FormValues {
  companyName: string;
  inn: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  estimatedWeightKg: string;
  cuts: string;
  comment: string;
}

export function HorecaForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>();
  const [result, setResult] = useState<{ number: string; discountPercent: number; invoiceUrl: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(values: FormValues) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/horeca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, estimatedWeightKg: Number(values.estimatedWeightKg) })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; number?: string; discountPercent?: number; invoiceUrl?: string };
      if (!res.ok || !data.number) {
        setError(data.error ?? "Не удалось отправить заявку");
        return;
      }
      setResult({ number: data.number, discountPercent: data.discountPercent ?? 0, invoiceUrl: data.invoiceUrl ?? "#" });
    } catch {
      setError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="card p-8" role="status">
        <h2 className="text-xl font-bold">Заявка {result.number} принята</h2>
        <p className="mt-2 text-ink2">Скидка по объёму: −{result.discountPercent}%. Менеджер свяжется с вами, подтвердит ассортимент и выставит счёт. Мгновенный алерт уже ушёл нашей команде в Telegram.</p>
        <a href={result.invoiceUrl} className="btn btn-dark mt-6" download>
          <FileText size={18} strokeWidth={1.5} aria-hidden /> Скачать счёт (предварительный)
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card grid gap-4 p-6 md:p-8 md:grid-cols-2">
      <div className="rounded-card border border-line border-l-4 border-l-accent bg-bgalt px-5 py-4 md:col-span-2" role="note">
        <p className="flex items-center gap-2 font-bold"><ShieldCheck size={19} strokeWidth={1.5} aria-hidden className="text-accent" />Согласие на передачу и хранение персональных данных</p>
        <p className="mt-1 text-sm leading-relaxed text-ink2">
          Отправляя заявку, вы передаёте контактное лицо, телефон, город и реквизиты компании менеджеру и бухгалтерии ПСК «Оленевод»
          для подготовки коммерческого предложения и счёта; платёжному оператору передаются только реквизиты счёта. Данные хранятся
          на серверах в России, согласие можно отозвать в любой момент —{" "}
          <a className="text-accent underline" href="/privacy" target="_blank" rel="noreferrer">Политика конфиденциальности</a>,{" "}
          <a className="text-accent underline" href="/consent" target="_blank" rel="noreferrer">Согласие на обработку ПДн</a>.
        </p>
      </div>
      <div>
        <label htmlFor="h-company" className="field-label">Ресторан / компания *</label>
        <input id="h-company" className="input" placeholder="ООО «Север» или ресторан «Тундра»" {...register("companyName", { required: "Укажите компанию" })} />
        {errors.companyName && <p className="field-error">{errors.companyName.message}</p>}
      </div>
      <div>
        <label htmlFor="h-inn" className="field-label">ИНН *</label>
        <input id="h-inn" className="input" inputMode="numeric" placeholder="10 или 12 цифр" {...register("inn", { required: "Укажите ИНН", pattern: { value: /^\d{10}(\d{2})?$/, message: "ИНН — 10 или 12 цифр" } })} />
        {errors.inn && <p className="field-error">{errors.inn.message}</p>}
      </div>
      <div>
        <label htmlFor="h-city" className="field-label">Город *</label>
        <input id="h-city" className="input" placeholder="Москва" list="h-city-list" {...register("city", { required: "Укажите город" })} />
        <datalist id="h-city-list">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        {errors.city && <p className="field-error">{errors.city.message}</p>}
      </div>
      <div>
        <label htmlFor="h-contact" className="field-label">Контактное лицо *</label>
        <input id="h-contact" className="input" autoComplete="name" {...register("contactName", { required: "Укажите контактное лицо" })} />
        {errors.contactName && <p className="field-error">{errors.contactName.message}</p>}
      </div>
      <div>
        <label htmlFor="h-phone" className="field-label">Телефон *</label>
        <input id="h-phone" type="tel" inputMode="tel" className="input" placeholder="+7 (___) ___-__-__" {...register("phone", { required: "Укажите телефон" })} />
        {errors.phone && <p className="field-error">{errors.phone.message}</p>}
      </div>
      <div>
        <label htmlFor="h-email" className="field-label">Email для счёта</label>
        <input id="h-email" type="email" className="input" placeholder="zakupka@restoran.ru" {...register("email")} />
      </div>
      <div>
        <label htmlFor="h-weight" className="field-label">Плановый объём, кг * (от 15 кг)</label>
        <input id="h-weight" type="number" min={15} step="0.5" className="input" placeholder="25" {...register("estimatedWeightKg", { required: "Укажите вес", min: { value: 15, message: "Минимальный оптовый объём — 15 кг" } })} />
        {errors.estimatedWeightKg && <p className="field-error">{errors.estimatedWeightKg.message}</p>}
      </div>
      <div>
        <label htmlFor="h-cuts" className="field-label">Какие отрубы нужны</label>
        <input id="h-cuts" className="input" placeholder="Вырезка, фарш, язык…" {...register("cuts")} />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="h-comment" className="field-label">Комментарий</label>
        <textarea id="h-comment" rows={3} className="input" placeholder="Частота поставок, требования к заморозке и упаковке…" {...register("comment")} />
      </div>
      {error && <p className="text-sm font-medium text-accent md:col-span-2" role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-accent md:col-span-2">
        <Send size={18} strokeWidth={1.5} aria-hidden /> {busy ? "Отправляем…" : "Получить счёт и предложение"}
      </button>
      <p className="text-xs leading-relaxed text-ink2 md:col-span-2">
        Передача и хранение данных: контактное лицо, телефон, город и реквизиты компании передаются менеджеру B2B и бухгалтерии
        ПСК «Оленевод» для подготовки предложения и счёта, а на платёжный оператор — только реквизиты счёта. Данные хранятся
        на серверах в России по <a className="underline" href="/privacy" target="_blank" rel="noreferrer">политике конфиденциальности</a> и{" "}
        <a className="underline" href="/consent" target="_blank" rel="noreferrer">согласию на обработку персональных данных</a>; согласие можно отозвать в любой момент.
      </p>
    </form>
  );
}
