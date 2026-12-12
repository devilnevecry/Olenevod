"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Lock } from "lucide-react";
import { useCart } from "@/lib/cart";
import { deliveryPrice, etaLabel, formatPrice, normalizePhone } from "@venison/core/pricing";
import { DELIVERY_ZONES } from "@venison/core/seed-data";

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
  deliveryProvider: string;
  agreePrivacy: boolean;
  agreeOffer: boolean;
}

export function CheckoutForm({ freeShippingFromRub = 7000 }: { freeShippingFromRub?: number }) {
  const router = useRouter();
  const { items, subtotalRub, clear } = useCart();
  const [zoneId, setZoneId] = useState("moscow");
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ discountRub: number; freeShipping: boolean } | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
    defaultValues: { payment: "demo", deliveryProvider: "zones", agreePrivacy: false, agreeOffer: false }
  });
  const city = watch("city");
  const street = watch("street");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("taiga_promo");
      if (saved) setPromoCode(saved);
    } catch { /* ignore */ }
  }, []);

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
        setSuggestions((data.suggestions ?? []).map((s) => s.value).slice(0, 4));
      } catch { setSuggestions([]); }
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

  const zone = useMemo(() => DELIVERY_ZONES.find((z) => z.id === zoneId), [zoneId]);
  const discount = promo?.discountRub ?? 0;
  const delivery = deliveryPrice(zone, subtotalRub - discount, freeShippingFromRub, promo?.freeShipping ?? false);
  const total = subtotalRub - discount + delivery;

  async function onSubmit(values: FormValues) {
    setError(null);
    const phone = normalizePhone(values.phone);
    if (!phone) { setError("Укажите телефон в формате +7 (___) ___-__-__"); return; }
    if (items.length === 0) { setError("Корзина пуста"); return; }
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
          deliveryZoneId: zoneId,
          deliveryProvider: values.deliveryProvider,
          paymentProvider: values.payment,
          promoCode: promoCode.trim() || undefined,
          comment: values.comment || undefined
        })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; token?: string; paymentUrl?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? "Не удалось оформить заказ");
        return;
      }
      clear();
      try { localStorage.setItem("taiga_last_phone", phone); sessionStorage.removeItem("taiga_promo"); } catch { /* ignore */ }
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

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="card space-y-8 p-6 md:p-8">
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
              <input id="city" autoComplete="address-level2" className="input" placeholder="Москва" {...register("city", { required: "Укажите город" })} />
              {errors.city && <p className="field-error">{errors.city.message}</p>}
            </div>
            <div>
              <label htmlFor="street" className="field-label">Улица *</label>
              <input id="street" autoComplete="address-line1" className="input" placeholder="Тверская" {...register("street", { required: "Укажите улицу" })} />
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
          <p className="mt-2 text-sm text-ink2">Подсказки DaData подключатся автоматически, когда владелец укажет ключ API. Без ключа адрес вводится вручную.</p>
        </fieldset>

        <fieldset>
          <legend className="text-lg font-bold">Доставка</legend>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="zone" className="field-label">Регион</label>
              <select id="zone" value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="input">
                {DELIVERY_ZONES.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
              {zone && <p className="mt-2 text-sm text-ink2">Ориентировочно: {etaLabel(zone)}{zone.coldChain ? " · в термобоксе с хладагентами" : ""}</p>}
            </div>
            <div>
              <label htmlFor="deliveryProvider" className="field-label">Способ</label>
              <select id="deliveryProvider" className="input" {...register("deliveryProvider")}>
                <option value="zones">Курьер из магазина (зоны)</option>
                <option value="pickup">Самовывоз из пункта</option>
                <option value="cdek">СДЭК (если подключён)</option>
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-lg font-bold">Оплата</legend>
          <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Способ оплаты">
            {[
              ["demo", "Онлайн картой (демо-режим)"],
              ["yookassa", "Онлайн картой через ЮKassa"],
              ["cod", "Наложенный платёж при получении"],
              ["invoice", "По счёту для юрлиц"]
            ].map(([value, label]) => (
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
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" {...register("agreePrivacy", { required: "Нужно согласие на обработку данных" })} />
            <span>Соглашаюсь с обработкой персональных данных по <a className="text-accent underline" href="/info/privacy" target="_blank" rel="noreferrer">политике конфиденциальности</a> *</span>
          </label>
          {errors.agreePrivacy && <p className="field-error">{errors.agreePrivacy.message}</p>}
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" {...register("agreeOffer", { required: "Нужно принять оферту" })} />
            <span>Принимаю условия <a className="text-accent underline" href="/info/offer" target="_blank" rel="noreferrer">публичной оферты</a> *</span>
          </label>
          {errors.agreeOffer && <p className="field-error">{errors.agreeOffer.message}</p>}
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
            <input id="promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="input uppercase" placeholder="TAIGA10" autoComplete="off" />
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

        <button type="submit" disabled={submitting} className="btn btn-accent mt-5 w-full">
          <Lock size={18} strokeWidth={1.5} aria-hidden /> {submitting ? "Оформляем…" : `Оформить · ${formatPrice(total)}`}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-ink2">
          Резерв товара хранится 30 минут. Демо-оплата не списывает деньги.
        </p>
      </aside>
    </form>
  );
}
