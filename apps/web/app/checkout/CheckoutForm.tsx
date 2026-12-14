"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Lock, AlertTriangle, ShieldCheck } from "lucide-react";
import { useCart } from "@/lib/cart";
import { calcColdChainShipping, formatPrice, normalizePhone } from "@venison/core/pricing";
import { CITIES, suggestStreets, findCity } from "@venison/core/cities";
import type { PaymentMode, PickupPoint } from "@venison/core/types";

interface FormValues {
  name: string;
  phone: string;
  email: string;
  city: string;
  street: string;
  house: string;
  flat: string;
  comment: string;
  payment: string;
  deliveryMethod: string;
  pickupPointId: string;
  agreePd: boolean;
  agreeOffer: boolean;
  agreeMarketing: boolean;
}

interface StockIssue { variantId: string; name: string; requested: number; available: number; }

export function CheckoutForm({
  freeShippingFromRub = 7000,
  paymentMode = "demo",
  shippingBoxRub = 350,
  shippingPerKgRub = 90,
  pickupPoints = [],
  localPilot = false
}: {
  freeShippingFromRub?: number;
  paymentMode?: PaymentMode;
  shippingBoxRub?: number;
  shippingPerKgRub?: number;
  pickupPoints?: PickupPoint[];
  localPilot?: boolean;
}) {
  const router = useRouter();
  const { items, subtotalRub, clear } = useCart();
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ discountRub: number; freeShipping: boolean } | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stockIssues, setStockIssues] = useState<StockIssue[]>([]);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      payment: localPilot ? "cod" : paymentMode === "yookassa" ? "yookassa" : "demo",
      deliveryMethod: "courier",
      pickupPointId: "",
      agreePd: false,
      agreeOffer: false,
      agreeMarketing: false
    }
  });
  const city = watch("city");
  const street = watch("street");
  const deliveryMethod = watch("deliveryMethod");
  const pickupPointId = watch("pickupPointId");

  const weightGrams = useMemo(
    () => items.reduce((s, i) => s + i.qty * (i.weightGrams ?? 500), 0),
    [items]
  );

  // Pilot mode: city locked to Vorkuta.
  useEffect(() => {
    if (localPilot) setValue("city", "Воркута");
  }, [localPilot, setValue]);

  // Default city from header selection
  useEffect(() => {
    try {
      const saved = localStorage.getItem("olenevod_city");
      if (saved) setValue("city", saved);
    } catch { /* ignore */ }
  }, [setValue]);

  // Live stock re-validation (also re-checked right before submit).
  useEffect(() => {
    if (items.length === 0) { setStockIssues([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: items.map((i) => ({ variantId: i.variantId, qty: i.qty })) })
        });
        const data = (await res.json().catch(() => ({}))) as { issues?: StockIssue[] };
        if (!cancelled) setStockIssues(data.issues ?? []);
      } catch { if (!cancelled) setStockIssues([]); }
    })();
    return () => { cancelled = true; };
  }, [items]);

  // DaData street suggestions when key configured; bundled hints otherwise.
  useEffect(() => {
    const q = `${city} ${street}`.trim();
    if (q.length < 5) { setSuggestions([]); return; }
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/dadata/suggest", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q })
        });
        const data = (await res.json().catch(() => ({}))) as { suggestions?: Array<{ value: string }> };
        const remote = (data.suggestions ?? []).map((s) => s.value);
        setSuggestions(remote.length ? remote : suggestStreets(city ?? "", street ?? ""));
      } catch {
        setSuggestions(suggestStreets(city ?? "", street ?? ""));
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [city, street]);

  async function applyPromo(codeOverride?: string) {
    const code = (codeOverride ?? promoCode).trim();
    if (!code) return;
    const res = await fetch("/api/promo/validate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotalRub })
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reason?: string; discountRub?: number; freeShipping?: boolean };
    if (res.ok && data.ok) {
      setPromo({ discountRub: data.discountRub ?? 0, freeShipping: Boolean(data.freeShipping) });
      setPromoMsg("Промокод применён.");
    } else {
      setPromo(null);
      setPromoMsg(data.reason ?? "Промокод не подошёл");
    }
  }

  const discount = promo?.discountRub ?? 0;
  const cityInfo = useMemo(() => findCity(city ?? ""), [city]);
  const quote = useMemo(
    () => calcColdChainShipping({
      cityName: city,
      weightGrams,
      subtotalRub: subtotalRub - discount,
      freeFromRub: freeShippingFromRub,
      boxRub: shippingBoxRub,
      perKgRub: shippingPerKgRub
    }),
    [city, weightGrams, subtotalRub, discount, freeShippingFromRub, shippingBoxRub, shippingPerKgRub]
  );
  const pointsInCity = useMemo(
    () => pickupPoints.filter((p) => !city || p.city.toLowerCase() === city.trim().toLowerCase()),
    [pickupPoints, city]
  );
  const delivery = deliveryMethod === "pickup" ? 0 : (promo?.freeShipping ? 0 : quote.priceRub);
  const total = subtotalRub - discount + delivery;

  async function onSubmit(values: FormValues) {
    setError(null);
    const phone = normalizePhone(values.phone);
    if (!phone) { setError("Укажите телефон в формате +7 (9XX или 8XX) — например, +7 (900) 123-45-67"); return; }
    if (items.length === 0) { setError("Корзина пуста"); return; }

    // Fresh stock check right before submission.
    try {
      const check = await fetch("/api/cart/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: items.map((i) => ({ variantId: i.variantId, qty: i.qty })) })
      });
      const checkData = (await check.json().catch(() => ({}))) as { issues?: StockIssue[] };
      if ((checkData.issues ?? []).length > 0) {
        setStockIssues(checkData.issues ?? []);
        setError("Часть товаров закончилась, пока вы оформляли заказ. Уменьшите количество в корзине.");
        return;
      }
    } catch { /* server re-validates atomically anyway */ }

    setSubmitting(true);
    try {
      const addressParts = [values.city, values.street, values.house, values.flat ? `кв. ${values.flat}` : ""].filter(Boolean);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
          customerName: values.name,
          customerPhone: phone,
          customerEmail: values.email || undefined,
          address: addressParts.join(", "),
          cityName: values.city,
          deliveryProvider: values.deliveryMethod === "pickup" ? "pickup" : "zones",
          pickupPointId: values.deliveryMethod === "pickup" && values.pickupPointId ? values.pickupPointId : undefined,
          paymentProvider: values.payment,
          promoCode: promoCode.trim() || undefined,
          comment: values.comment || undefined,
          marketingConsent: Boolean(values.agreeMarketing)
        })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; messages?: string[]; token?: string; paymentUrl?: string };
      if (!res.ok || !data.token) {
        setError([data.error ?? "Не удалось оформить заказ", ...(data.messages ?? [])].join(" "));
        return;
      }
      clear();
      try { localStorage.setItem("olenevod_last_phone", phone); sessionStorage.removeItem("olenevod_promo"); } catch { /* ignore */ }
      if (data.paymentUrl && values.payment === "yookassa") {
        window.location.href = data.paymentUrl;
        return;
      }
      router.push(`/checkout/success?token=${encodeURIComponent(data.token)}`);
    } catch {
      setError("Ошибка сети. Проверьте соединение и попробуйте ещё раз.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="text-lg font-semibold">Корзина пуста — оформлять нечего</p>
        <p className="mt-2 text-ink2">Добавьте товары из каталога и вернитесь сюда.</p>
      </div>
    );
  }

  const paymentOptions = [
    ...(localPilot
      ? [["cod", "Оплата при получении (Воркута)"]]
      : paymentMode === "yookassa"
        ? [["yookassa", "Онлайн через ЮKassa — карта, СБП, SberPay, T-Pay"]]
        : [["demo", "Онлайн картой (демо-режим)"], ["yookassa", "Онлайн через ЮKassa — карта, СБП, SberPay, T-Pay"]]),
    ...(localPilot ? [] : [["cod", "Оплата при получении (Воркута)"]]),
    ["invoice", "Безналичный счёт для юрлиц и ИП"]
  ] as Array<[string, string]>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="card space-y-8 p-6 md:p-8">
        {stockIssues.length > 0 && (
          <div className="rounded-xl bg-bgalt px-4 py-3" role="alert">
            <p className="flex items-center gap-2 font-semibold text-accent"><AlertTriangle size={18} strokeWidth={1.5} aria-hidden />Не хватает на складе:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {stockIssues.map((i) => (
                <li key={i.variantId}>{i.name}: в корзине {i.requested} шт., максимум в наличии: {i.available} шт.</li>
              ))}
            </ul>
            <p className="mt-2 text-sm"><Link href="/cart" className="font-semibold text-accent hover:underline">Вернуться в корзину и изменить количество</Link></p>
          </div>
        )}

        <div className="rounded-card border border-line border-l-4 border-l-accent bg-bgalt px-5 py-4" role="note" aria-label="Уведомление о персональных данных">
          <p className="flex items-center gap-2 font-bold"><ShieldCheck size={20} strokeWidth={1.5} aria-hidden className="text-accent" />Согласие на сбор и обработку персональных данных</p>
          <p className="mt-2 text-sm leading-relaxed text-ink2">
            При оформлении вы передаёте нам <strong className="text-ink">имя, телефон и адрес доставки</strong>. Эти данные нужны, чтобы связаться
            с вами и привезти заказ: они передаются <strong className="text-ink">курьерской службе и платёжному оператору (ЮKassa) только для
            исполнения вашего заказа</strong>, после чего хранятся на серверах в России в течение сроков, нужных для бухгалтерского и
            налогового учёта, и затем удаляются. Без этой передачи доставка невозможна. Полный текст —{" "}
            <a className="text-accent underline" href="/privacy" target="_blank" rel="noreferrer">Политика конфиденциальности</a> и{" "}
            <a className="text-accent underline" href="/consent" target="_blank" rel="noreferrer">Согласие на обработку ПДн</a>.
            Согласие можно отозвать в любой момент (почта и телефон — в политике): тогда данные будут удалены.
            Ниже отдельно отметьте согласие — оно не проставляется автоматически.
          </p>
        </div>

        <fieldset>
          <legend className="text-lg font-bold">Контакты</legend>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="name" className="field-label">Имя *</label>
              <input id="name" autoComplete="name" className="input" placeholder="Как обращаться к вам" {...register("name", { required: "Укажите имя" })} />
              {errors.name && <p className="field-error">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="phone" className="field-label">Телефон *</label>
              <input id="phone" type="tel" autoComplete="tel" inputMode="tel" className="input" placeholder="+7 (___) ___-__-__" {...register("phone", { required: "Укажите телефон" })} />
              {errors.phone && <p className="field-error">{errors.phone.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="email" className="field-label">Email для чека (необязательно)</label>
              <input id="email" type="email" autoComplete="email" className="input" placeholder="you@example.ru" {...register("email")} />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-lg font-bold">Адрес доставки</legend>
          <div className="relative mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="city" className="field-label">Город *</label>
              <input id="city" autoComplete="address-level2" className="input" placeholder="Воркута" list={localPilot ? undefined : "city-list"} readOnly={localPilot} {...register("city", { required: "Укажите город" })} />
              <datalist id="city-list">
                {CITIES.map((c) => <option key={c.name} value={c.name}>{c.region}</option>)}
              </datalist>
              {localPilot && <p className="mt-1 text-sm font-medium text-accent" role="status">Пилотный запуск: доставляем и выдаём заказы только в Воркуте.</p>}
              {cityInfo && <p className="mt-1 text-sm text-ink2">{cityInfo.region} · {cityInfo.district} округ · индекс {cityInfo.postalIndex} · доставка {cityInfo.etaMinDays}–{cityInfo.etaMaxDays} дн.</p>}
              {errors.city && <p className="field-error">{errors.city.message}</p>}
            </div>
            <div>
              <label htmlFor="street" className="field-label">Улица *</label>
              <input id="street" autoComplete="address-line1" className="input" placeholder="Тверская" list="street-list" {...register("street", { required: "Укажите улицу" })} />
              <datalist id="street-list">
                {suggestStreets(city ?? "", street ?? "", 8).map((s) => <option key={s} value={s} />)}
              </datalist>
              {errors.street && <p className="field-error">{errors.street.message}</p>}
            </div>
            <div>
              <label htmlFor="house" className="field-label">Дом *</label>
              <input id="house" className="input" placeholder="1" {...register("house", { required: "Укажите дом" })} />
              {errors.house && <p className="field-error">{errors.house.message}</p>}
            </div>
            <div>
              <label htmlFor="flat" className="field-label">Квартира</label>
              <input id="flat" className="input" placeholder="42" {...register("flat")} />
            </div>
            {suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-line bg-white shadow-lg" aria-label="Подсказки адреса">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" className="flex min-h-[44px] w-full items-center px-4 text-left hover:bg-bgalt" onClick={() => { setValue("street", s); setSuggestions([]); }}>
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-2 text-sm text-ink2">Подсказки улиц работают из встроенного справочника; при заданном ключе DaData адрес уточняется по живой базе.</p>
        </fieldset>

        <fieldset>
          <legend className="text-lg font-bold">Доставка</legend>
          <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Способ доставки">
            <label className="card flex min-h-[44px] cursor-pointer items-center gap-3 px-4 py-3 has-[:checked]:border-accent">
              <input type="radio" value="courier" className="h-5 w-5 accent-[#9B2D3A]" {...register("deliveryMethod")} />
              <span className="font-medium">Курьером в термобоксе (−18 °C) — {quote.free ? "бесплатно" : formatPrice(delivery)} · {quote.etaMinDays}–{quote.etaMaxDays} дн.</span>
            </label>
            <label className="card flex min-h-[44px] cursor-pointer items-center gap-3 px-4 py-3 has-[:checked]:border-accent">
              <input type="radio" value="pickup" className="h-5 w-5 accent-[#9B2D3A]" {...register("deliveryMethod")} />
              <span className="font-medium">Самовывоз из пункта выдачи — бесплатно</span>
            </label>
          </div>
          {deliveryMethod === "courier" && (
            <p className="mt-2 text-sm text-ink2">{quote.breakdown} · вес заказа {(weightGrams / 1000).toFixed(1)} кг</p>
          )}
          {deliveryMethod === "pickup" && (
            <div className="mt-3">
              {pointsInCity.length > 0 ? (
                <div>
                  <label htmlFor="pickupPointId" className="field-label">Пункт выдачи</label>
                  <select id="pickupPointId" className="input" {...register("pickupPointId")}>
                    <option value="">Выберите ближайший тур</option>
                    {pointsInCity.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.address}</option>)}
                  </select>
                  {pickupPointId && <p className="mt-1 text-sm text-ink2">{pointsInCity.find((p) => p.id === pickupPointId)?.address}</p>}
                </div>
              ) : (
                <p className="text-sm text-accent" role="status">В городе «{city || "—"}» пункта самовывоза пока нет — выберите курьерскую доставку или город Воркута.</p>
              )}
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-lg font-bold">Оплата</legend>
          <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Способ оплаты">
            {paymentOptions.map(([value, label]) => (
              <label key={value} className="card flex min-h-[44px] cursor-pointer items-center gap-3 px-4 py-3 has-[:checked]:border-accent">
                <input type="radio" value={value} className="h-5 w-5 accent-[#9B2D3A]" {...register("payment")} />
                <span className="font-medium">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="comment" className="field-label">Комментарий к заказу</label>
          <textarea id="comment" rows={3} className="input" placeholder="Удобное время доставки, код подъезда…" {...register("comment")} />
        </div>

        <div className="space-y-2">
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" {...register("agreePd", { required: "Нужно согласие на обработку персональных данных" })} />
            <span>Соглашаюсь с обработкой персональных данных по <a className="text-accent underline" href="/privacy" target="_blank" rel="noreferrer">политике конфиденциальности</a> и <a className="text-accent underline" href="/consent" target="_blank" rel="noreferrer">согласию</a> (152-ФЗ) *</span>
          </label>
          {errors.agreePd && <p className="field-error">{errors.agreePd.message}</p>}
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" {...register("agreeOffer", { required: "Нужно принять оферту" })} />
            <span>Принимаю условия <a className="text-accent underline" href="/offer" target="_blank" rel="noreferrer">публичной оферты</a> *</span>
          </label>
          {errors.agreeOffer && <p className="field-error">{errors.agreeOffer.message}</p>}
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-ink2">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" {...register("agreeMarketing")} />
            <span>Необязательно: хочу получать новости о поставках, рецептах и акциях. Можно отписаться в любой момент.</span>
          </label>
        </div>
      </div>

      <aside className="card p-6 lg:sticky lg:top-20" aria-label="Ваш заказ">
        <h2 className="text-lg font-bold">Ваш заказ</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {items.map((i) => (
            <li key={i.variantId} className="flex justify-between gap-3">
              <span>{i.productName} ({i.label}) × <span className="tnum">{i.qty}</span></span>
              <span className="tnum">{formatPrice(i.qty * i.unitPriceRub)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5">
          <label htmlFor="promo" className="field-label">Промокод</label>
          <div className="flex gap-2">
            <input id="promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="input uppercase" placeholder="OLENEVOD10" autoComplete="off" />
            <button type="button" onClick={() => applyPromo()} className="btn btn-ghost shrink-0">Применить</button>
          </div>
          {promoMsg && <p className="mt-2 text-sm" role="status">{promoMsg}</p>}
        </div>
        <dl className="tnum mt-5 space-y-2 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between"><dt>Товары</dt><dd>{formatPrice(subtotalRub)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-success"><dt>Скидка</dt><dd>−{formatPrice(discount)}</dd></div>}
          <div className="flex justify-between"><dt>Доставка</dt><dd>{delivery === 0 ? "Бесплатно" : formatPrice(delivery)}</dd></div>
          <div className="flex justify-between text-lg font-bold"><dt>Итого</dt><dd>{formatPrice(total)}</dd></div>
        </dl>

        {error && <p className="mt-4 rounded-xl bg-bgalt px-4 py-3 text-sm font-medium text-accent" role="alert">{error}</p>}

        <button type="submit" disabled={submitting || stockIssues.length > 0} className="btn btn-accent mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">
          <Lock size={18} strokeWidth={1.5} aria-hidden /> {submitting ? "Оформляем…" : `Оформить · ${formatPrice(total)}`}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-ink2">
          Резерв товара хранится 30 минут. Демо-оплата не списывает деньги.
        </p>
      </aside>
    </form>
  );
}
