"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBasket, Bell } from "lucide-react";
import { formatPrice, normalizePhone } from "@venison/core/pricing";
import type { Product } from "@venison/core/types";
import { useCart } from "@/lib/cart";

export function ProductInteractive({ product }: { product: Product }) {
  const router = useRouter();
  const { add, items } = useCart();
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [waitlistPhone, setWaitlistPhone] = useState("");
  const [waitlistMsg, setWaitlistMsg] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const available = variant ? variant.onHand - variant.reserved : 0;
  const inCart = items.find((i) => i.variantId === variant?.id)?.qty ?? 0;
  const remaining = Math.max(0, available - inCart);

  function handleAdd() {
    if (!variant) return;
    add({
      variantId: variant.id,
      productSlug: product.slug,
      productName: product.name,
      label: variant.label,
      sku: variant.sku,
      unitPriceRub: variant.priceRub,
      weightGrams: variant.weightGrams,
      maxStock: available
    }, Math.min(qty, Math.max(1, remaining)));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  }

  async function joinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(waitlistPhone);
    if (!phone) { setWaitlistMsg("Укажите телефон в формате +7 …"); return; }
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, phone })
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setWaitlistMsg(res.ok ? "Готово: напишем и позвоним, как только товар появится." : (data.error ?? "Не удалось оставить заявку"));
    if (res.ok) router.refresh();
  }

  if (!variant) return null;

  return (
    <div>
      <fieldset>
        <legend className="field-label">Вес упаковки</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Вес упаковки">
          {product.variants.map((v) => {
            const avail = v.onHand - v.reserved;
            const selected = v.id === variant.id;
            return (
              <button key={v.id} type="button" role="radio" aria-checked={selected} disabled={avail <= 0}
                onClick={() => { setVariantId(v.id); setQty(1); }}
                className={`min-h-[44px] rounded-full border px-5 font-semibold transition-colors ${selected ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-ink"} ${avail <= 0 ? "cursor-not-allowed opacity-45" : ""}`}>
                <span className="tnum">{v.label}</span>
                <span className="tnum ml-2 text-sm font-normal opacity-85">{formatPrice(v.priceRub)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <p className="tnum mt-4 text-2xl font-bold" aria-live="polite">
        {formatPrice(variant.priceRub)}
        {variant.oldPriceRub && <span className="ml-3 text-base font-normal text-ink2 line-through">{formatPrice(variant.oldPriceRub)}</span>}
      </p>
      <p className="mt-1 text-sm text-ink2">Артикул: {variant.sku}{variant.batch ? ` · Партия ${variant.batch}` : ""}{variant.expiresAt ? ` · Годен до ${variant.expiresAt}` : ""}</p>

      {available > 0 ? (
        <>
          <p className={`mt-4 text-sm font-semibold ${available <= 3 ? "text-accent" : available <= 9 ? "text-[#8A5A12]" : "text-success"}`} role="status">
            {available <= 3 ? `Осталось мало: ${available} уп.` : `В наличии: ${available} уп.`}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2" aria-label="Количество">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Уменьшить количество" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white"><Minus size={18} strokeWidth={1.5} aria-hidden /></button>
              <span className="tnum min-w-10 text-center text-lg font-semibold" aria-live="polite">{Math.min(qty, Math.max(1, remaining))}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, remaining), q + 1))} disabled={remaining <= qty} aria-label="Увеличить количество" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white disabled:cursor-not-allowed disabled:opacity-40"><Plus size={18} strokeWidth={1.5} aria-hidden /></button>
            </div>
            <button type="button" onClick={handleAdd} disabled={remaining <= 0} className="btn btn-accent disabled:cursor-not-allowed disabled:opacity-50">
              <ShoppingBasket size={19} strokeWidth={1.5} aria-hidden /> {added ? "Добавлено в корзину" : remaining <= 0 ? "Максимум в корзине" : "В корзину"}
            </button>
          </div>
          {(remaining <= qty || inCart > 0) && (
            <p className="mt-2 text-sm font-medium text-accent" role="status">
              Максимум в наличии: {available} шт.{inCart > 0 ? ` В корзине уже ${inCart} шт.` : ""}
            </p>
          )}
        </>
      ) : (
        <div className="card mt-5 bg-bgalt p-5">
          <p className="font-semibold text-accent">Сейчас нет в наличии</p>
          <p className="mt-1 text-sm text-ink2">Оставьте телефон — сообщим, как только партия поступит, или предложим предзаказ.</p>
          <form onSubmit={joinWaitlist} className="mt-4 flex flex-wrap gap-2">
            <label htmlFor="waitlist-phone" className="sr-only">Телефон для уведомления</label>
            <input id="waitlist-phone" type="tel" autoComplete="tel" inputMode="tel" value={waitlistPhone} onChange={(e) => setWaitlistPhone(e.target.value)} placeholder="+7 (___) ___-__-__" className="input max-w-[260px]" />
            <button type="submit" className="btn btn-dark"><Bell size={18} strokeWidth={1.5} aria-hidden />Сообщить о появлении</button>
          </form>
          <p className="mt-2 text-xs text-ink2">Телефон используем только чтобы сообщить о поступлении товара; хранится на сервере в России (<a className="underline" href="/consent" target="_blank" rel="noreferrer">согласие</a>).</p>
          {waitlistMsg && <p className="mt-3 text-sm" role="status">{waitlistMsg}</p>}
        </div>
      )}
    </div>
  );
}
