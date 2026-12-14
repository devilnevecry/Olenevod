"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, Tag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { deliveryPrice, etaLabel, formatPrice } from "@venison/core/pricing";
import { DELIVERY_ZONES } from "@venison/core/seed-data";

export function CartView({ freeShippingFromRub = 7000 }: { freeShippingFromRub?: number }) {
  const { items, subtotalRub, setQty, remove } = useCart();
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promoResult, setPromoResult] = useState<{ discountRub: number; freeShipping: boolean } | null>(null);
  const [zoneId, setZoneId] = useState("moscow");

  async function applyPromo() {
    if (!promoCode.trim()) return;
    const res = await fetch("/api/promo/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoCode, subtotalRub })
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reason?: string; discountRub?: number; freeShipping?: boolean };
    if (res.ok && data.ok) {
      setPromoResult({ discountRub: data.discountRub ?? 0, freeShipping: Boolean(data.freeShipping) });
      setPromoMsg("Промокод применён. Итог пересчитан ниже и при оформлении.");
      try { sessionStorage.setItem("olenevod_promo", promoCode.trim().toUpperCase()); } catch { /* ignore */ }
    } else {
      setPromoResult(null);
      setPromoMsg(data.reason ?? "Промокод не подошёл");
    }
  }

  if (items.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="text-xl font-semibold">Корзина пуста</p>
        <p className="mt-2 text-ink2">В каталоге — стейки, фарш, колбасы и подарочные наборы.</p>
        <Link href="/catalog" className="btn btn-accent mt-6">Перейти в каталог</Link>
      </div>
    );
  }

  const zone = DELIVERY_ZONES.find((z) => z.id === zoneId);
  const discount = promoResult?.discountRub ?? 0;
  const delivery = deliveryPrice(zone, subtotalRub - discount, freeShippingFromRub, promoResult?.freeShipping ?? false);
  const total = subtotalRub - discount + delivery;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
      <ul className="card divide-y divide-line">
        {items.map((item) => (
          <li key={item.variantId} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-[180px]">
              <p className="font-semibold">{item.productName}</p>
              <p className="text-sm text-ink2">{item.label} · {item.sku}</p>
              <p className="tnum mt-1 text-sm text-ink2">{formatPrice(item.unitPriceRub)} / уп.</p>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty(item.variantId, item.qty - 1)} aria-label={`Уменьшить количество: ${item.productName}`} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white"><Minus size={16} strokeWidth={1.5} aria-hidden /></button>
                <span className="tnum min-w-8 text-center font-semibold" aria-live="polite">{item.qty}</span>
                <button type="button" onClick={() => setQty(item.variantId, item.qty + 1)} disabled={item.maxStock !== undefined && item.qty >= item.maxStock} aria-label={`Увеличить количество: ${item.productName}`} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white disabled:cursor-not-allowed disabled:opacity-40"><Plus size={16} strokeWidth={1.5} aria-hidden /></button>
              </div>
              {item.maxStock !== undefined && item.qty >= item.maxStock && (
                <p className="mt-1 text-sm font-medium text-accent" role="status">Максимум в наличии: {item.maxStock} шт.</p>
              )}
            </div>
            <p className="tnum font-semibold">{formatPrice(item.qty * item.unitPriceRub)}</p>
            <button type="button" onClick={() => remove(item.variantId)} aria-label={`Удалить ${item.productName} из корзины`} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt"><Trash2 size={18} strokeWidth={1.5} aria-hidden /></button>
          </li>
        ))}
      </ul>

      <aside className="card p-6" aria-label="Итоги корзины">
        <h2 className="text-lg font-bold">Итоги</h2>
        <div className="mt-4">
          <label htmlFor="cart-promo" className="field-label">Промокод</label>
          <div className="flex gap-2">
            <input id="cart-promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="OLENEVOD10" className="input uppercase" autoComplete="off" />
            <button type="button" onClick={applyPromo} className="btn btn-ghost shrink-0"><Tag size={17} strokeWidth={1.5} aria-hidden />OK</button>
          </div>
          {promoMsg && <p className="mt-2 text-sm" role="status">{promoMsg}</p>}
        </div>
        <div className="mt-5">
          <label htmlFor="cart-zone" className="field-label">Регион доставки</label>
          <select id="cart-zone" value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="input">
            {DELIVERY_ZONES.map((z) => <option key={z.id} value={z.id}>{z.name} — {etaLabel(z)}</option>)}
          </select>
          {zone && <p className="mt-2 text-sm text-ink2">Срок: {etaLabel(zone)}{zone.freeFromRub > 0 ? ` · бесплатно от ${formatPrice(zone.freeFromRub)}` : ""}</p>}
        </div>
        <dl className="tnum mt-6 space-y-2 text-[15px]">
          <div className="flex justify-between"><dt>Товары</dt><dd>{formatPrice(subtotalRub)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-success"><dt>Скидка</dt><dd>−{formatPrice(discount)}</dd></div>}
          <div className="flex justify-between"><dt>Доставка</dt><dd>{delivery === 0 ? "Бесплатно" : formatPrice(delivery)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Итого</dt><dd>{formatPrice(total)}</dd></div>
        </dl>
        <Link href="/checkout" className="btn btn-accent mt-6 w-full">Оформить заказ</Link>
        <p className="mt-3 text-center text-sm text-ink2"><Link href="/catalog" className="font-medium text-accent hover:underline">Продолжить покупки</Link></p>
      </aside>
    </div>
  );
}
