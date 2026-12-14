"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface CartItem {
  variantId: string;
  productSlug: string;
  productName: string;
  label: string;
  sku: string;
  unitPriceRub: number;
  weightGrams?: number;
  /** Live available stock at add time (onHand - reserved). Qty is clamped to it. */
  maxStock?: number;
  qty: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalRub: number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "olenevod_cart_v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      // Legacy pre-rebrand key migration (taiga_cart_v1 -> olenevod_cart_v1).
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("taiga_cart_v1");
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    const max = item.maxStock ?? 99;
    if (max <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      if (existing) {
        const cap = Math.min(item.maxStock ?? existing.maxStock ?? 99, 99);
        return prev.map((i) => i.variantId === item.variantId
          ? { ...i, weightGrams: item.weightGrams ?? i.weightGrams, maxStock: cap, qty: Math.max(1, Math.min(cap, i.qty + qty)) }
          : i);
      }
      return [...prev, { ...item, qty: Math.min(max, 99, Math.max(1, qty)) }];
    });
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setItems((prev) => qty <= 0
      ? prev.filter((i) => i.variantId !== variantId)
      : prev.map((i) => {
          if (i.variantId !== variantId) return i;
          const cap = Math.min(i.maxStock ?? 99, 99);
          return { ...i, qty: Math.max(1, Math.min(cap, qty)) };
        }));
  }, []);

  const remove = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotalRub: items.reduce((s, i) => s + i.qty * i.unitPriceRub, 0),
    add, setQty, remove, clear
  }), [items, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
