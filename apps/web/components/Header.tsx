"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBasket, Menu, X, User } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Brandmark } from "./Brandmark";
import { CartDrawer } from "./CartDrawer";
import { CitySelect } from "./CitySelect";

export function Header({ brand }: { brand: string }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className={`sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur transition-shadow duration-200 ${scrolled ? "shadow-[0_1px_16px_rgba(29,29,31,0.10)]" : ""}`}>
        <div className="mx-auto flex h-[52px] max-w-container items-center justify-between gap-4 px-4">
          <Link href="/" className="flex min-h-[44px] items-center gap-2 text-ink" aria-label={`${brand} — на главную`}>
            <Brandmark size={28} />
            <span className="text-[17px] font-bold tracking-tight">{brand}</span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
            <Link href="/catalog" className="flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium hover:bg-bgalt">Каталог</Link>
            <Link href="/#story" className="flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium hover:bg-bgalt">От тундры</Link>
            <Link href="/#faq" className="flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium hover:bg-bgalt">Вопросы</Link>
            <Link href="/horeca" className="flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium hover:bg-bgalt">Для ресторанов</Link>
            <Link href="/delivery" className="flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium hover:bg-bgalt">Доставка</Link>
            <Link href="/account" className="flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium hover:bg-bgalt">
              <User size={18} strokeWidth={1.5} aria-hidden /> Кабинет
            </Link>
          </nav>
          <div className="flex items-center gap-1">
            <CitySelect />
            <button type="button" onClick={() => setCartOpen(true)} className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt" aria-label={`Корзина, товаров: ${count}`}>
              <ShoppingBasket size={22} strokeWidth={1.5} aria-hidden />
              {count > 0 && (
                <span className="tnum absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">{count}</span>
              )}
            </button>
            <button type="button" onClick={() => setOpen((v) => !v)} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt lg:hidden" aria-label={open ? "Закрыть меню" : "Открыть меню"} aria-expanded={open}>
              {open ? <X size={22} strokeWidth={1.5} aria-hidden /> : <Menu size={22} strokeWidth={1.5} aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-line px-4 py-2 lg:hidden" aria-label="Мобильная навигация">
            <Link href="/catalog" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center font-medium">Каталог</Link>
            <Link href="/#story" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center font-medium">От тундры до вашей кухни</Link>
            <Link href="/cart" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center font-medium">Корзина</Link>
            <Link href="/account" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center font-medium">Личный кабинет</Link>
          </nav>
        )}
      </header>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
