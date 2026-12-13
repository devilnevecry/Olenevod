"use client";

import { ShoppingBasket } from "lucide-react";
import { useCart, type CartItem } from "@/lib/cart";

export function QuickAdd({ item }: { item: Omit<CartItem, "qty"> }) {
  const { items, add } = useCart();
  const inCart = items.find((i) => i.variantId === item.variantId)?.qty ?? 0;
  const max = item.maxStock ?? 0;
  const atMax = max > 0 && inCart >= max;

  if (max <= 0) {
    return <p className="mt-3 text-sm font-medium text-accent" role="status">Нет в наличии</p>;
  }
  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={atMax}
        onClick={() => add(item, 1)}
        className="btn btn-dark w-full !min-h-[44px] text-sm"
        aria-label={atMax ? `${item.productName}: максимум в корзине` : `Добавить в корзину: ${item.productName}, ${item.label}`}
      >
        <ShoppingBasket size={17} strokeWidth={1.5} aria-hidden />
        {atMax ? "Максимум в корзине" : inCart > 0 ? `В корзину (уже ${inCart} шт.)` : "В корзину"}
      </button>
      {atMax && <p className="mt-2 text-sm font-medium text-accent" role="status">Максимум в наличии: {max} шт.</p>}
    </div>
  );
}
