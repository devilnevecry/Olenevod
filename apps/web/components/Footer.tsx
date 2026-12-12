import Link from "next/link";
import { Brandmark } from "./Brandmark";
import { getSettings } from "@/lib/store";

export function Footer() {
  const s = getSettings();
  return (
    <footer className="bg-dark text-white">
      <div className="mx-auto grid max-w-container gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold"><Brandmark size={26} /> {s.brand}</p>
          <p className="mt-3 max-w-[34ch] text-sm text-white/70">Оленина из Ямала с доставкой по России в термобоксах.</p>
        </div>
        <nav aria-label="Магазин">
          <p className="mb-3 font-semibold">Магазин</p>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/catalog">Каталог</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/cart">Корзина</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/account">Личный кабинет</Link></li>
          </ul>
        </nav>
        <nav aria-label="Информация">
          <p className="mb-3 font-semibold">Информация</p>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/info/offer">Оферта</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/info/privacy">Конфиденциальность</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center hover:text-white" href="/info/delivery">Доставка и возврат</Link></li>
          </ul>
        </nav>
        <div>
          <p className="mb-3 font-semibold">Контакты</p>
          <address className="space-y-2 text-sm not-italic text-white/80">
            <p>{s.address}</p>
            <p><a className="inline-flex min-h-[44px] items-center" href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a></p>
            <p><a className="inline-flex min-h-[44px] items-center" href={`mailto:${s.email}`}>{s.email}</a></p>
          </address>
        </div>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-container px-4 py-5 text-xs text-white/60">
          © {s.legalName} · ИНН {s.inn} · ОГРН {s.ogrn}. Цены указаны в рублях. Юридические шаблоны — с пометкой для проверки юристом.
        </p>
      </div>
    </footer>
  );
}
