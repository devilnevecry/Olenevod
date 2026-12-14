"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Send, KeyRound, RefreshCcw } from "lucide-react";
import { formatPrice, normalizePhone } from "@venison/core/pricing";
import { useCart } from "@/lib/cart";
import { ORDER_STATUS_LABELS } from "@venison/core/state-machine";
import type { Order } from "@venison/core/types";

interface LoginStatus { confirmed: boolean; orders: Order[]; phone?: string; }

export function AccountClient({ botUsername }: { botUsername: string }) {
  const { add } = useCart();
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<LoginStatus | null>(null);
  const [reorderMsg, setReorderMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedPhone = localStorage.getItem("olenevod_last_phone");
      if (savedPhone) setPhone(savedPhone);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!token || status?.confirmed) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/account/login-status?token=${encodeURIComponent(token)}`);
        const data = (await res.json().catch(() => ({}))) as LoginStatus;
        if (data.confirmed) setStatus(data);
      } catch { /* polling continues */ }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [token, status?.confirmed]);

  async function startLogin() {
    const normalized = normalizePhone(phone);
    if (!normalized) { setMessage("Укажите телефон в формате +7 …"); return; }
    const res = await fetch("/api/account/login-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: normalized })
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; token?: string; code?: string };
    if (!res.ok || !data.token) { setMessage(data.error ?? "Не удалось создать код входа"); return; }
    setToken(data.token);
    setCode(data.code ?? null);
    setMessage("Код создан. Подтвердите вход в Telegram-боте кнопкой ниже или командой /start с кодом.");
    try { localStorage.setItem("olenevod_last_phone", normalized); } catch { /* ignore */ }
  }

  async function devConfirm() {
    if (!token) return;
    const res = await fetch("/api/account/dev-confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token })
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { setMessage(data.error ?? "Dev-подтверждение недоступно"); return; }
    const statusRes = await fetch(`/api/account/login-status?token=${encodeURIComponent(token)}`);
    const statusData = (await statusRes.json().catch(() => ({}))) as LoginStatus;
    setStatus(statusData);
    setMessage("Вход подтверждён (dev-режим).");
  }

  async function reorder(order: Order) {
    setReorderMsg(null);
    const skipped: string[] = [];
    let added = 0;
    for (const line of order.lines) {
      try {
        const res = await fetch("/api/orders/last-price", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId: line.variantId })
        });
        if (!res.ok) { skipped.push(line.productName); continue; }
        const data = (await res.json()) as { variantId: string; sku: string; label: string; priceRub: number; weightGrams?: number; available?: number; productSlug?: string };
        add({
          variantId: data.variantId,
          productSlug: data.productSlug ?? "",
          productName: line.productName,
          label: data.label,
          sku: data.sku,
          unitPriceRub: data.priceRub,
          weightGrams: data.weightGrams,
          maxStock: data.available
        }, line.qty);
        added++;
      } catch {
        skipped.push(line.productName);
      }
    }
    if (added === 0) {
      setReorderMsg(`Ничего не добавлено: недоступны — ${skipped.join(", ")}.`);
    } else if (skipped.length > 0) {
      setReorderMsg(`В корзину добавлено позиций: ${added}. Недоступны сейчас: ${skipped.join(", ")}. Откройте корзину кнопкой сверху.`);
    } else {
      setReorderMsg(`В корзину добавлено позиций: ${added} с актуальными ценами. Откройте корзину кнопкой сверху, чтобы оформить.`);
    }
  }

  const deepLink = token ? `https://t.me/${botUsername}?start=login_${token}` : null;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.4fr]">
      <section className="card p-6" aria-labelledby="acct-login">
        <h2 id="acct-login" className="flex items-center gap-2 text-lg font-bold"><KeyRound size={20} strokeWidth={1.5} aria-hidden /> Вход по коду из Telegram</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink2">
          Паролей на сайте нет: одноразовый код подтверждает владение номером телефона через нашего бота.
        </p>
        <div className="mt-5">
          <label htmlFor="acct-phone" className="field-label">Телефон</label>
          <input id="acct-phone" type="tel" autoComplete="tel" className="input" placeholder="+7 (___) ___-__-__" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <p className="mt-3 rounded-xl bg-bgalt px-3 py-2 text-xs leading-relaxed text-ink2" role="note">
          <strong className="text-ink">Согласие на передачу данных:</strong> телефон передаётся нашему Telegram-боту для подтверждения входа
          и сохраняется на сервере в России для истории заказов. См. <a className="text-accent underline" href="/privacy" target="_blank" rel="noreferrer">политику конфиденциальности</a> и{" "}
          <a className="text-accent underline" href="/consent" target="_blank" rel="noreferrer">согласие</a>; отзыв — в любой момент.
        </p>
        <button type="button" onClick={startLogin} className="btn btn-accent mt-4 w-full"><Send size={18} strokeWidth={1.5} aria-hidden />Получить код входа</button>
        {code && (
          <div className="mt-4 rounded-xl bg-bgalt px-4 py-3" role="status">
            <p className="text-sm text-ink2">Ваш одноразовый код (демо-показ; в проде код виден только в боте):</p>
            <p className="tnum mt-1 text-2xl font-bold tracking-widest">{code}</p>
          </div>
        )}
        {deepLink && (
          <p className="mt-4">
            <a href={deepLink} target="_blank" rel="noreferrer" className="btn btn-dark w-full">Подтвердить в Telegram</a>
          </p>
        )}
        {token && !status?.confirmed && (
          <button type="button" onClick={devConfirm} className="btn btn-ghost mt-3 w-full">
            <RefreshCcw size={17} strokeWidth={1.5} aria-hidden /> Подтвердить без Telegram (dev)
          </button>
        )}
        {message && <p className="mt-4 text-sm" role="status">{message}</p>}
        {status?.confirmed && <p className="mt-4 font-semibold text-success" role="status">Вход выполнен{status.phone ? ` для ${status.phone}` : ""}. История заказов — справа.</p>}
      </section>

      <section aria-labelledby="acct-orders">
        <h2 id="acct-orders" className="text-xl font-bold">Мои заказы</h2>
        {reorderMsg && <p className="mt-3 text-sm" role="status">{reorderMsg}</p>}
        {!status?.confirmed && (
          <p className="card mt-4 p-6 text-ink2">После подтверждения входа здесь появятся заказы с этого номера телефона.</p>
        )}
        {status?.confirmed && status.orders.length === 0 && (
          <p className="card mt-4 p-6 text-ink2">Заказов пока нет. <Link href="/catalog" className="font-semibold text-accent hover:underline">Заглянуть в каталог</Link></p>
        )}
        <div className="mt-4 space-y-4">
          {(status?.orders ?? []).map((o) => (
            <article key={o.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold">Заказ {o.number}</p>
                <span className="rounded-full bg-bgalt px-3 py-1 text-sm font-semibold">{ORDER_STATUS_LABELS[o.status]}</span>
              </div>
              <ul className="mt-3 text-sm text-ink2">
                {o.lines.map((l, i) => <li key={i}>{l.productName} ({l.label}) × {l.qty}</li>)}
              </ul>
              <p className="tnum mt-3 font-semibold">{formatPrice(o.totalRub)}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/track/${o.token}`} className="btn btn-ghost">Отследить</Link>
                <button type="button" onClick={() => reorder(o)} className="btn btn-accent">Повторить заказ</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
