"use client";

import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";

export function CitySelect() {
  const [city, setCity] = useState("Воркута");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("olenevod_city") || localStorage.getItem("taiga_city") || document.cookie.match(/(?:^|;\s*)olenevod_city=([^;]*)/)?.[1] || document.cookie.match(/(?:^|;\s*)taiga_city=([^;]*)/)?.[1];
      if (saved) setCity(decodeURIComponent(saved));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`);
        const data = (await res.json()) as { cities?: Array<{ name: string }> };
        if (!cancelled) setOptions((data.cities ?? []).map((c) => c.name));
      } catch { if (!cancelled) setOptions([]); }
    })();
    return () => { cancelled = true; };
  }, [open, query]);

  function choose(name: string) {
    setCity(name);
    setOpen(false);
    try {
      localStorage.setItem("olenevod_city", name);
      document.cookie = `olenevod_city=${encodeURIComponent(name)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
    } catch { /* ignore */ }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Ваш город: ${city}. Изменить город доставки`}
        className="flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-medium hover:bg-bgalt"
      >
        <MapPin size={18} strokeWidth={1.5} aria-hidden />
        <span className="hidden sm:inline">{city}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-[300px] rounded-card border border-line bg-white p-4 shadow-xl" role="dialog" aria-label="Выбор города доставки">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Город доставки</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть выбор города" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-bgalt">
              <X size={18} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          <label htmlFor="header-city-search" className="field-label mt-2">Поиск города</label>
          <input
            id="header-city-search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например, Москва"
            autoComplete="off"
          />
          <ul className="mt-2 max-h-[260px] overflow-y-auto">
            {options.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => choose(name)} className="flex min-h-[44px] w-full items-center rounded-lg px-3 text-left hover:bg-bgalt" aria-current={name === city ? "true" : undefined}>
                  {name}{name === city ? " · выбран" : ""}
                </button>
              </li>
            ))}
            {options.length === 0 && <li className="px-3 py-2 text-sm text-ink2">Ничего не нашлось — попробуйте другое название.</li>}
          </ul>
          <p className="mt-2 text-xs text-ink2">Срок и стоимость термодоставки пересчитаются в корзине и при оформлении.</p>
        </div>
      )}
    </div>
  );
}
