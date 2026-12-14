"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@venison/core/pricing";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, subtotalRub, setQty, remove } = useCart();
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Корзина">
      <button type="button" aria-label="Закрыть корзину" className="animate-fade-in absolute inset-0 bg-dark/50" onClick={onClose} />
      <aside className="animate-drawer-in absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-bg shadow-xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">Корзина</h2>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt">
            <X size={22} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <p className="text-ink2">Корзина пуста. Загляните в каталог — там стейки, фарш и деликатесы из оленины.</p>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.variantId} className="border-b border-line pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-sm text-ink2">{item.label} · {item.sku}</p>
                    </div>
                    <button type="button" onClick={() => remove(item.variantId)} aria-label={`Удалить ${item.productName}`} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt">
                      <Trash2 size={18} strokeWidth={1.5} aria-hidden />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setQty(item.variantId, item.qty - 1)} aria-label="Уменьшить количество" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white"><Minus size={16} strokeWidth={1.5} aria-hidden /></button>
                      <span className="tnum min-w-8 text-center font-semibold">{item.qty}</span>
                      <button type="button" onClick={() => setQty(item.variantId, item.qty + 1)} disabled={item.maxStock !== undefined && item.qty >= item.maxStock} aria-label="Увеличить количество" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-white disabled:cursor-not-allowed disabled:opacity-40"><Plus size={16} strokeWidth={1.5} aria-hidden /></button>
                    </div>
                    <span className="tnum font-semibold">{formatPrice(item.qty * item.unitPriceRub)}</span>
                  </div>
                  {item.maxStock !== undefined && item.qty >= item.maxStock && (
                    <p className="mt-1 text-sm font-medium text-accent" role="status">Максимум в наличии: {item.maxStock} шт.</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        {items.length > 0 && (
          <div className="border-t border-line px-5 py-4">
            <p className="tnum mb-3 flex justify-between"><span>Товары</span><strong>{formatPrice(subtotalRub)}</strong></p>
            <Link href="/cart" onClick={onClose} className="btn btn-ghost mb-2 w-full">Открыть корзину</Link>
            <Link href="/checkout" onClick={onClose} className="btn btn-accent w-full">Оформить заказ</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
