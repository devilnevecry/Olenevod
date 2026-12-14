"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, Package, Boxes, ListOrdered, Settings2, Tag, ScrollText, Users, AlertTriangle, Printer } from "lucide-react";
import { formatPrice } from "@venison/core/pricing";
import { ORDER_STATUS_LABELS, ORDER_TRANSITIONS } from "@venison/core/state-machine";
import type { HorecaLead, Order, OrderStatus, PickupPoint, Product, Settings, Variant } from "@venison/core/types";
import { CITIES } from "@venison/core/cities";

interface Overview {
  ordersCount: number;
  byStatus: Record<string, number>;
  recentOrders: Order[];
  lowStock: Variant[];
  movements: Array<{ id: string; variantId: string; type: string; qty: number; createdAt: string; reason?: string }>;
  products: Product[];
  settings: Settings;
  admins: Array<{ email: string; name: string; role: string }>;
  audit: Array<{ id: string; actor: string; action: string; meta?: string; createdAt: string }>;
  waitlist: Array<{ id: string; variantId: string; phone: string; notified: boolean }>;
  pickupPoints: PickupPoint[];
  horecaLeads: HorecaLead[];
}

type Tab = "orders" | "stock" | "catalog" | "settings" | "promos" | "audit";

function csrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)olenevod_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : "";
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init?.headers as Record<string, string> | undefined) };
  if (init?.method && init.method !== "GET") headers["x-csrf-token"] = csrfToken();
  const res = await fetch(url, { ...init, headers, credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Ошибка ${res.status}`);
  return data;
}

export function AdminClient() {
  const [me, setMe] = useState<{ email: string; role: string; usingDefaultCredentials: boolean } | null>(null);
  const [email, setEmail] = useState("owner@olenevod.local");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<Tab>("orders");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const overview = await apiJson<Overview>("/api/admin/overview");
      setData(overview);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить данные");
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then(async (r) => (r.ok ? ((await r.json()) as { email: string; role: string; usingDefaultCredentials: boolean }) : null))
      .then((v) => { if (v) { setMe(v); void load(); } })
      .catch(() => undefined);
  }, [load]);

  async function login() {
    setLoginError(null);
    try {
      const res = await apiJson<{ email: string; role: string }>("/api/auth/login", {
        method: "POST", body: JSON.stringify({ email, password })
      });
      setMe({ email: res.email, role: res.role, usingDefaultCredentials: email === "owner@olenevod.local" && password === "change-me-please-123" });
      setPassword("");
      await load();
    } catch (e) {
      setLoginError(e instanceof Error ? e.message : "Ошибка входа");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
    setMe(null);
    setData(null);
  }

  async function act(fn: () => Promise<unknown>, message: string) {
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка операции");
    }
  }

  if (!me) {
    return (
      <div className="card mx-auto max-w-[460px] p-8">
        <h1 className="text-2xl font-bold">Вход для персонала</h1>
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-email" className="field-label">Email</label>
            <input id="admin-email" type="email" autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="admin-password" className="field-label">Пароль</label>
            <input id="admin-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void login(); }} />
          </div>
          {loginError && <p className="text-sm font-medium text-accent" role="alert">{loginError}</p>}
          <button type="button" onClick={() => void login()} className="btn btn-accent w-full"><LogIn size={18} strokeWidth={1.5} aria-hidden />Войти</button>
          <p className="text-sm text-ink2">Демо-доступы: owner@olenevod.local / change-me-please-123 (OWNER), manager@olenevod.local / manager-change-me-123 (MANAGER). Смените перед продакшеном.</p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "orders", label: "Заказы", icon: <ListOrdered size={18} strokeWidth={1.5} aria-hidden /> },
    { id: "stock", label: "Склад", icon: <Boxes size={18} strokeWidth={1.5} aria-hidden /> },
    { id: "catalog", label: "Каталог", icon: <Package size={18} strokeWidth={1.5} aria-hidden /> },
    { id: "settings", label: "Настройки", icon: <Settings2 size={18} strokeWidth={1.5} aria-hidden /> },
    { id: "promos", label: "Промокоды", icon: <Tag size={18} strokeWidth={1.5} aria-hidden /> },
    { id: "audit", label: "Аудит и остатки", icon: <ScrollText size={18} strokeWidth={1.5} aria-hidden /> }
  ];

  return (
    <div>
      <p className="mb-5 flex items-start gap-3 rounded-card border border-line bg-bgalt px-5 py-4 text-sm" role="note">
        <AlertTriangle size={20} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-accent" />
        <span>
          <strong>Перед публичным запуском</strong> подайте уведомление оператора персональных данных в Роскомнадзор:{" "}
          <a className="font-semibold text-accent hover:underline" href="https://pd.rkn.gov.ru/operators-registry/notification/form/" target="_blank" rel="noreferrer">pd.rkn.gov.ru</a>.
          {" "}Страницы «Политика» (/privacy) и «Согласие» (/consent) уже опубликованы и берут реквизиты из настроек.
        </span>
      </p>
      {me.usingDefaultCredentials && (
        <p className="mb-5 flex items-start gap-3 rounded-card border border-accent bg-white px-5 py-4 text-accent" role="alert">
          <AlertTriangle size={22} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
          <span><strong>Используются учётные данные по умолчанию.</strong> Смените ADMIN_PASSWORD и пароль менеджера в продакшене перед запуском.</span>
        </p>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink2">Вы вошли как <strong className="text-ink">{me.email}</strong> ({me.role === "OWNER" ? "Владелец" : "Менеджер"})</p>
        <button type="button" onClick={() => void logout()} className="btn btn-ghost"><LogOut size={17} strokeWidth={1.5} aria-hidden />Выйти</button>
      </div>

      {notice && <p className="mb-4 rounded-xl bg-bgalt px-4 py-3 text-sm font-medium text-success" role="status">{notice}</p>}
      {error && <p className="mb-4 rounded-xl bg-bgalt px-4 py-3 text-sm font-medium text-accent" role="alert">{error}</p>}
      {!data && <p className="text-ink2">Загрузка…</p>}

      {data && (
        <>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Разделы админки">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={`flex min-h-[44px] items-center gap-2 rounded-full border px-4 font-semibold ${tab === t.id ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-ink"}`}>
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {tab === "orders" && (
            <section className="mt-6" aria-label="Заказы">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((s) => (
                  <div key={s} className="card px-4 py-3 text-center">
                    <p className="tnum text-xl font-bold">{data.byStatus[s] ?? 0}</p>
                    <p className="text-xs text-ink2">{ORDER_STATUS_LABELS[s]}</p>
                  </div>
                ))}
              </div>
              {data.lowStock.length > 0 && (
                <p className="mt-4 rounded-xl bg-bgalt px-4 py-3 text-sm">Мало на складе (≤ порога): {data.lowStock.map((v) => `${v.sku} — ${v.onHand - v.reserved}`).join(", ")}</p>
              )}
              <div className="mt-6 space-y-4">
                {data.recentOrders.length === 0 && <p className="card p-6 text-ink2">Заказов пока нет. Сделайте тестовый заказ из каталога.</p>}
                {[...data.recentOrders].reverse().map((o) => (
                  <OrderRow key={o.id} order={o} onAct={act} />
                ))}
              </div>
              {data.waitlist.filter((w) => !w.notified).length > 0 && (
                <div className="card mt-6 p-5">
                  <h3 className="font-bold">Лист ожидания (новые)</h3>
                  <ul className="mt-2 text-sm text-ink2">
                    {data.waitlist.filter((w) => !w.notified).map((w) => <li key={w.id}>{w.variantId.slice(0, 8)}… · {w.phone}</li>)}
                  </ul>
                </div>
              )}
            </section>
          )}

          {tab === "stock" && <StockTab data={data} onAct={act} />}
          {tab === "catalog" && <CatalogTab data={data} onAct={act} />}
          {tab === "settings" && <SettingsTab data={data} role={me.role} onAct={act} />}
          {tab === "promos" && <PromosTab onAct={act} />}
          {tab === "audit" && (
            <section className="mt-6 grid gap-6 lg:grid-cols-2" aria-label="Журналы">
              <div className="card p-5">
                <h3 className="font-bold">Движения склада</h3>
                <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto text-sm">
                  {data.movements.map((m) => (
                    <li key={m.id} className="border-b border-line pb-2">
                      <span className="tnum font-semibold">{m.type} ×{m.qty}</span> · {m.variantId.slice(0, 8)}… {m.reason ? `· ${m.reason}` : ""} <span className="text-ink2">· {new Date(m.createdAt).toLocaleString("ru-RU")}</span>
                    </li>
                  ))}
                  {data.movements.length === 0 && <li className="text-ink2">Движений пока нет.</li>}
                </ul>
              </div>
              <div className="card p-5">
                <h3 className="font-bold">Аудит действий персонала</h3>
                <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto text-sm">
                  {data.audit.map((a) => (
                    <li key={a.id} className="border-b border-line pb-2">{a.action} — {a.actor}{a.meta ? ` · ${a.meta}` : ""} <span className="text-ink2">· {new Date(a.createdAt).toLocaleString("ru-RU")}</span></li>
                  ))}
                  {data.audit.length === 0 && <li className="text-ink2">Журнал пуст.</li>}
                </ul>
              </div>
            </section>
          )}
          {tab === "audit" && (
            <section className="card mt-6 p-5" aria-label="HoReCa заявки">
              <h3 className="font-bold">HoReCa-заявки ({data.horecaLeads.length})</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {[...data.horecaLeads].reverse().map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                    <span><strong>{l.number}</strong> · {l.companyName} (ИНН {l.inn}) · {l.estimatedWeightKg} кг · скидка {l.discountPercent}% · {l.city} · {l.phone} · статус {l.status}</span>
                    <a href={`/api/horeca/invoice?token=${l.token}`} className="font-semibold text-accent hover:underline">Счёт</a>
                  </li>
                ))}
                {data.horecaLeads.length === 0 && <li className="text-ink2">Заявок пока нет. Форма — на странице /horeca.</li>}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function OrderRow({ order, onAct }: { order: Order; onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const [tracking, setTracking] = useState(order.trackingNumber ?? "");
  const allowed = ORDER_TRANSITIONS[order.status];
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">Заказ {order.number} · <span className="tnum">{formatPrice(order.totalRub)}</span></p>
        <span className="rounded-full bg-bgalt px-3 py-1 text-sm font-semibold">{ORDER_STATUS_LABELS[order.status]}</span>
      </div>
      <p className="mt-2 text-sm text-ink2">{order.customerName} · {order.customerPhone} · {order.address}</p>
      <ul className="mt-2 text-sm">
        {order.lines.map((l, i) => <li key={i}>{l.productName} ({l.label}) × {l.qty}</li>)}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {allowed.map((s) => (
          <button key={s} type="button" className="btn btn-ghost !px-4"
            onClick={() => void onAct(() => apiJson("/api/admin/orders", { method: "POST", body: JSON.stringify({ orderId: order.id, toStatus: s, commit: s === "PAID" }) }), `Заказ ${order.number}: ${ORDER_STATUS_LABELS[s]}`)}>
            {ORDER_STATUS_LABELS[s]}
          </button>
        ))}
        <button type="button" className="btn btn-ghost !px-4" onClick={() => void onAct(() => apiJson("/api/admin/orders", { method: "POST", body: JSON.stringify({ orderId: order.id, commit: true }) }), "Резерв подтверждён")}>Подтвердить оплату (COD)</button>
        <Link href={`/admin/packing/${order.id}`} className="btn btn-ghost !px-4"><Printer size={17} strokeWidth={1.5} aria-hidden />Упаковочный лист</Link>
        <Link href={`/track/${order.token}`} className="btn btn-ghost !px-4">Ссылка клиента</Link>
      </div>
      <div className="mt-3 flex max-w-[520px] gap-2">
        <label htmlFor={`track-${order.id}`} className="sr-only">Трек-номер заказа {order.number}</label>
        <input id={`track-${order.id}`} value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Трек-номер" className="input" />
        <button type="button" className="btn btn-dark shrink-0" onClick={() => void onAct(() => apiJson("/api/admin/orders", { method: "POST", body: JSON.stringify({ orderId: order.id, trackingNumber: tracking }) }), "Трек-номер сохранён")}>Сохранить</button>
      </div>
    </article>
  );
}

function StockTab({ data, onAct }: { data: Overview; onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const [receiptQty, setReceiptQty] = useState<Record<string, string>>({});
  const [countQty, setCountQty] = useState<Record<string, string>>({});
  const [csvText, setCsvText] = useState("sku,onHand\n");
  const [writeoffReason, setWriteoffReason] = useState<Record<string, string>>({});
  const variants = data.products.flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })));

  return (
    <section className="mt-6" aria-label="Склад">
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-bgalt">
            <tr><th className="px-4 py-3">Артикул</th><th className="px-4 py-3">Товар</th><th className="px-4 py-3">На складе</th><th className="px-4 py-3">Резерв</th><th className="px-4 py-3">Доступно</th><th className="px-4 py-3">Быстро</th><th className="px-4 py-3">Приход / инвентаризация</th></tr>
          </thead>
          <tbody>
            {variants.map(({ product, variant: v }) => {
              const avail = v.onHand - v.reserved;
              return (
                <tr key={v.id} className="border-t border-line">
                  <td className="tnum px-4 py-3 font-medium">{v.sku}</td>
                  <td className="px-4 py-3">{product.name} ({v.label}){v.batch ? <span className="block text-xs text-ink2">Партия {v.batch}</span> : null}</td>
                  <td className="tnum px-4 py-3 font-semibold">{v.onHand}</td>
                  <td className="tnum px-4 py-3">{v.reserved}</td>
                  <td className={`tnum px-4 py-3 font-semibold ${avail <= data.settings.lowStockThreshold ? "text-accent" : "text-success"}`}>{avail}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button type="button" aria-label={`−1 ${v.sku}`} className="min-h-[44px] min-w-[44px] rounded-full border border-line bg-white font-bold" onClick={() => void onAct(() => apiJson("/api/admin/stock", { method: "POST", body: JSON.stringify({ variantId: v.id, op: "adjust", qty: -1 }) }), "−1 сохранено")}>−1</button>
                      <button type="button" aria-label={`+1 ${v.sku}`} className="min-h-[44px] min-w-[44px] rounded-full border border-line bg-white font-bold" onClick={() => void onAct(() => apiJson("/api/admin/stock", { method: "POST", body: JSON.stringify({ variantId: v.id, op: "adjust", qty: 1 }) }), "+1 сохранено")}>+1</button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-2">
                      <div className="flex gap-1">
                        <label className="sr-only" htmlFor={`receipt-${v.id}`}>Приход, количество для {v.sku}</label>
                        <input id={`receipt-${v.id}`} type="number" min={1} className="input !w-24" placeholder="Кол-во" value={receiptQty[v.id] ?? ""} onChange={(e) => setReceiptQty((s) => ({ ...s, [v.id]: e.target.value }))} />
                        <button type="button" className="btn btn-ghost !px-3" onClick={() => void onAct(() => apiJson("/api/admin/stock", { method: "POST", body: JSON.stringify({ variantId: v.id, op: "receipt", qty: Number(receiptQty[v.id] || 0) }) }), "Приход проведён")}>Приход</button>
                      </div>
                      <div className="flex gap-1">
                        <label className="sr-only" htmlFor={`count-${v.id}`}>Фактический остаток для {v.sku}</label>
                        <input id={`count-${v.id}`} type="number" min={0} className="input !w-24" placeholder="Факт" value={countQty[v.id] ?? ""} onChange={(e) => setCountQty((s) => ({ ...s, [v.id]: e.target.value }))} />
                        <button type="button" className="btn btn-ghost !px-3" onClick={() => void onAct(() => apiJson("/api/admin/stock", { method: "POST", body: JSON.stringify({ variantId: v.id, op: "setCount", qty: Number(countQty[v.id] ?? v.onHand) }) }), "Инвентаризация сохранена")}>Учёт</button>
                      </div>
                      <div className="flex gap-1">
                        <label className="sr-only" htmlFor={`writeoff-${v.id}`}>Причина списания для {v.sku}</label>
                        <input id={`writeoff-${v.id}`} className="input !w-32" placeholder="Причина" value={writeoffReason[v.id] ?? ""} onChange={(e) => setWriteoffReason((s) => ({ ...s, [v.id]: e.target.value }))} />
                        <button type="button" className="btn btn-ghost !px-3" onClick={() => void onAct(() => apiJson("/api/admin/stock", { method: "POST", body: JSON.stringify({ variantId: v.id, op: "writeoff", qty: 1, reason: writeoffReason[v.id] || "Списание" }) }), "Списана 1 шт.")}>−1 списание</button>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card mt-6 p-5">
        <h3 className="font-bold">CSV: экспорт и импорт остатков</h3>
        <p className="mt-1 text-sm text-ink2">Экспорт — кнопка ниже. Импорт принимает заголовок sku,onHand и выставляет фактические остатки (инвентаризация).</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/api/admin/stock-csv" className="btn btn-dark">Скачать stock.csv</a>
        </div>
        <label htmlFor="csv-import" className="field-label mt-5">CSV для импорта</label>
        <textarea id="csv-import" rows={6} className="input font-mono text-sm" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
        <button type="button" className="btn btn-accent mt-3" onClick={() => void onAct(() => apiJson("/api/admin/stock-csv", { method: "POST", body: JSON.stringify({ csv: csvText }) }), "CSV импортирован")}>Импортировать CSV</button>
      </div>
    </section>
  );
}

function CatalogTab({ data, onAct }: { data: Overview; onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const [edits, setEdits] = useState<Record<string, { name?: string; kcal?: string; protein?: string; fat?: string; carbs?: string; composition?: string }>>({});
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPrice, setNewPrice] = useState("1500");
  const [newSku, setNewSku] = useState("");
  const [newStock, setNewStock] = useState("10");
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  async function upload(file: File | null) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form, credentials: "same-origin" });
    const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    setUploadMsg(res.ok ? `Фото сохранено: ${json.url}` : (json.error ?? "Не удалось загрузить фото"));
  }

  return (
    <section className="mt-6 space-y-6" aria-label="Каталог">
      <div className="card p-5">
        <h3 className="font-bold">Редактирование товаров и КБЖУ</h3>
        <div className="mt-4 space-y-6">
          {data.products.map((p) => (
            <div key={p.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
              <p className="font-semibold">{p.name} <span className="text-sm font-normal text-ink2">/{p.slug}</span></p>
              <div className="mt-3 grid gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <label htmlFor={`pname-${p.id}`} className="field-label">Название</label>
                  <input id={`pname-${p.id}`} className="input" defaultValue={p.name} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], name: e.target.value } }))} />
                </div>
                <div>
                  <label htmlFor={`pkcal-${p.id}`} className="field-label">Ккал / 100 г</label>
                  <input id={`pkcal-${p.id}`} type="number" className="input" defaultValue={p.kcalPer100g} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], kcal: e.target.value } }))} />
                </div>
                <div>
                  <label htmlFor={`pprot-${p.id}`} className="field-label">Белок / 100 г</label>
                  <input id={`pprot-${p.id}`} type="number" step="0.1" className="input" defaultValue={p.proteinPer100g} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], protein: e.target.value } }))} />
                </div>
                <div>
                  <label htmlFor={`pfat-${p.id}`} className="field-label">Жир / 100 г</label>
                  <input id={`pfat-${p.id}`} type="number" step="0.1" className="input" defaultValue={p.fatPer100g} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], fat: e.target.value } }))} />
                </div>
                <div>
                  <label htmlFor={`pcarbs-${p.id}`} className="field-label">Углеводы / 100 г</label>
                  <input id={`pcarbs-${p.id}`} type="number" step="0.1" className="input" defaultValue={p.carbsPer100g} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], carbs: e.target.value } }))} />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor={`pcomp-${p.id}`} className="field-label">Состав</label>
                  <input id={`pcomp-${p.id}`} className="input" defaultValue={p.composition} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: { ...s[p.id], composition: e.target.value } }))} />
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                {p.variants.map((v) => (
                  <div key={v.id} className="flex items-end gap-1">
                    <div>
                      <label htmlFor={`price-${v.id}`} className="field-label">{v.label} · {v.sku}, ₽</label>
                      <input id={`price-${v.id}`} type="number" className="input !w-28" defaultValue={v.priceRub} onChange={(e) => setPrices((s) => ({ ...s, [v.id]: e.target.value }))} />
                    </div>
                  </div>
                ))}
                <button type="button" className="btn btn-dark" onClick={() => void onAct(() => {
                  const e = edits[p.id] ?? {};
                  const variant = p.variants[0];
                  return apiJson("/api/admin/products", {
                    method: "PATCH",
                    body: JSON.stringify({
                      productId: p.id,
                      name: e.name ?? p.name,
                      kcalPer100g: e.kcal ? Number(e.kcal) : p.kcalPer100g,
                      proteinPer100g: e.protein ? Number(e.protein) : p.proteinPer100g,
                      fatPer100g: e.fat ? Number(e.fat) : p.fatPer100g,
                      carbsPer100g: e.carbs ? Number(e.carbs) : p.carbsPer100g,
                      composition: e.composition ?? p.composition,
                      variantId: variant?.id,
                      priceRub: variant && prices[variant.id] ? Number(prices[variant.id]) : variant?.priceRub
                    })
                  });
                }, "Товар сохранён")}>Сохранить товар</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-bold">Новый товар</h3>
          <div className="mt-4 grid gap-3">
            <div><label htmlFor="new-name" className="field-label">Название</label><input id="new-name" className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Стейк из оленины" /></div>
            <div><label htmlFor="new-slug" className="field-label">Slug (латиница)</label><input id="new-slug" className="input" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="new-steak" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label htmlFor="new-price" className="field-label">Цена, ₽</label><input id="new-price" type="number" className="input" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} /></div>
              <div><label htmlFor="new-stock" className="field-label">Остаток</label><input id="new-stock" type="number" className="input" value={newStock} onChange={(e) => setNewStock(e.target.value)} /></div>
            </div>
            <div><label htmlFor="new-sku" className="field-label">Артикул</label><input id="new-sku" className="input" value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="OL-NEW-500" /></div>
            <button type="button" className="btn btn-accent" onClick={() => void onAct(() => apiJson("/api/admin/products", { method: "POST", body: JSON.stringify({ name: newName, slug: newSlug, categorySlug: "steaks", priceRub: Number(newPrice), onHand: Number(newStock), sku: newSku }) }), "Товар создан")}>Создать товар</button>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold">Загрузка фото товара</h3>
          <p className="mt-1 text-sm text-ink2">Изображение конвертируется в WebP (до 1600 px) и сохраняется в public/uploads.</p>
          <label htmlFor="media-upload" className="field-label mt-4">Файл изображения</label>
          <input id="media-upload" type="file" accept="image/*" className="input" onChange={(e) => void upload(e.target.files?.[0] ?? null)} />
          {uploadMsg && <p className="mt-3 text-sm" role="status">{uploadMsg}</p>}
        </div>
      </div>
    </section>
  );
}

function SettingsTab({ data, role, onAct }: { data: Overview; role: string; onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const s = data.settings;
  const [form, setForm] = useState<Settings>(s);
  const [staff, setStaff] = useState({ email: "", name: "", role: "MANAGER" as "OWNER" | "MANAGER", password: "" });
  useEffect(() => setForm(s), [s]);
  const isOwner = role === "OWNER";

  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-2" aria-label="Настройки">
      <div className="card p-5">
        <h3 className="font-bold">Магазин и реквизиты</h3>
        <div className="mt-3 rounded-xl bg-bgalt px-4 py-3 text-sm leading-relaxed">
          <p><strong>Продавец:</strong> ПСК «Оленевод» (юрлицо) — основной режим: все товары кооператива продаются по реквизитам ПСК (ИНН/ОГРН выше), документы закрываются от имени кооператива.</p>
          <p className="mt-2"><strong>Самозанятый / НПД</strong> (422-ФЗ «О проведении эксперимента по установлению специального налогового режима „Налог на профессиональный доход“»): режим применим только к собственной продукции самозанятого и не может использоваться для перепродажи товаров ПСК. Для продукции кооператива всегда используйте режим ПСК.</p>
          <div className="mt-3">
            <label htmlFor="set-seller-mode" className="field-label">Режим продавца на сайте</label>
            <select id="set-seller-mode" className="input" value={form.sellerMode} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, sellerMode: e.target.value as Settings["sellerMode"] }))}>
              <option value="psk">ПСК «Оленевод» — продавец кооператива (рекомендуется)</option>
              <option value="self-employed">Самозанятый / НПД (только собственная продукция физлица)</option>
            </select>
          </div>
        </div>
        {!isOwner && <p className="mt-2 text-sm text-accent">Настройки меняет только владелец (OWNER).</p>}
        <div className="mt-4 grid gap-3">
          {([
            ["brand", "Бренд"], ["legalName", "Юридическое название"], ["inn", "ИНН"], ["ogrn", "ОГРН"],
            ["kpp", "КПП"], ["okpo", "ОКПО"], ["chairman", "Председатель"],
            ["address", "Юридический адрес"], ["phone", "Телефон"], ["email", "Email"]
          ] as Array<[keyof Settings, string]>).map(([key, label]) => (
            <div key={key}>
              <label htmlFor={`set-${key}`} className="field-label">{label}</label>
              <input id={`set-${key}`} className="input" value={String(form[key] ?? "")} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
            </div>
          ))}
          <div className="grid grid-cols-3 gap-3">
            <div><label htmlFor="set-free" className="field-label">Бесплатная доставка от, ₽</label><input id="set-free" type="number" className="input" value={form.freeShippingFromRub} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, freeShippingFromRub: Number(e.target.value) }))} /></div>
            <div><label htmlFor="set-ttl" className="field-label">Резерв, мин</label><input id="set-ttl" type="number" className="input" value={form.reservationTtlMinutes} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, reservationTtlMinutes: Number(e.target.value) }))} /></div>
            <div><label htmlFor="set-low" className="field-label">Порог остатка</label><input id="set-low" type="number" className="input" value={form.lowStockThreshold} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: Number(e.target.value) }))} /></div>
          </div>
          <div>
            <label htmlFor="set-metrika" className="field-label">Яндекс.Метрика ID (необязательно)</label>
            <input id="set-metrika" className="input" value={form.yandexMetrikaId} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, yandexMetrikaId: e.target.value }))} />
          </div>
          <div>
            <label htmlFor="set-ga" className="field-label">Google Analytics ID — G-XXXXXXXXXX (необязательно)</label>
            <input id="set-ga" className="input" placeholder="G-XXXXXXXXXX" value={form.googleAnalyticsId} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, googleAnalyticsId: e.target.value.trim() }))} />
            <p className="mt-1 text-xs text-ink2">Обе метрики загружаются только после явного согласия посетителя в cookie-баннере.</p>
          </div>
          <div className="border-t border-line pt-4">
            <h4 className="font-bold">Соцсети (только российские платформы)</h4>
            <p className="mt-1 text-sm text-ink2">Пустое поле скрывает ссылку. Instagram/Facebook/Meta не поддерживаются.</p>
            <div className="mt-3 grid gap-3">
              {([
                ["socialVk", "ВКонтакте"], ["socialTelegramChannel", "Telegram-канал"], ["socialTelegramBot", "Telegram-бот магазина"],
                ["socialMax", "MAX"], ["socialDzen", "Дзен"], ["socialRutube", "Rutube"]
              ] as Array<[keyof Settings, string]>).map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`set-${key}`} className="field-label">{label}</label>
                  <input id={`set-${key}`} className="input" value={String(form[key] ?? "")} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-line pt-4">
            <h4 className="font-bold">Оплата: ЮKassa и режимы</h4>
            <div className="mt-3 grid gap-3">
              <div>
                <label htmlFor="set-payment-mode" className="field-label">Режим оплаты</label>
                <select id="set-payment-mode" className="input" value={form.paymentMode} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, paymentMode: e.target.value as Settings["paymentMode"] }))}>
                  <option value="demo">Демо (без ключей, PAYMENT_MODE=demo)</option>
                  <option value="yookassa">ЮKassa live — карты, СБП, SberPay, T-Pay</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-yk-shop" className="field-label">ЮKassa Shop ID</label>
                <input id="set-yk-shop" className="input" value={form.yookassaShopId} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, yookassaShopId: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="set-yk-secret" className="field-label">ЮKassa секретный ключ</label>
                <input id="set-yk-secret" type="password" className="input" placeholder={form.yookassaSecretKey ? "Задан — оставьте «***», чтобы не менять" : "Секретный ключ магазина"} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, yookassaSecretKey: e.target.value }))} />
                <p className="mt-1 text-xs text-ink2">Ключ можно также задать в `.env`: `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`, `PAYMENT_MODE=yookassa`.</p>
              </div>
            </div>
          </div>
          <div className="border-t border-line pt-4">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm font-medium">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#9B2D3A]" checked={Boolean(form.localPilot)} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, localPilot: e.target.checked }))} />
              <span>Пилотный запуск: продаём только в Воркуте (самовывоз + курьер по городу), заказы из других городов чекаут не примет. Выключите после запуска доставки по России.</span>
            </label>
          </div>
          <div className="border-t border-line pt-4">
            <h4 className="font-bold">Доставка и опт</h4>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div><label htmlFor="set-box" className="field-label">Термобокс, ₽</label><input id="set-box" type="number" className="input" value={form.shippingBoxRub} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, shippingBoxRub: Number(e.target.value) }))} /></div>
              <div><label htmlFor="set-perkg" className="field-label">Доставка за кг, ₽</label><input id="set-perkg" type="number" className="input" value={form.shippingPerKgRub} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, shippingPerKgRub: Number(e.target.value) }))} /></div>
              <div><label htmlFor="set-wmin" className="field-label">Опт минимум, кг</label><input id="set-wmin" type="number" className="input" value={form.wholesaleMinKg} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, wholesaleMinKg: Number(e.target.value) }))} /></div>
              <div><label htmlFor="set-w1" className="field-label">Опт тир 1, %</label><input id="set-w1" type="number" className="input" value={form.wholesaleTier1Percent} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, wholesaleTier1Percent: Number(e.target.value) }))} /></div>
              <div><label htmlFor="set-w2" className="field-label">Опт тир 2, %</label><input id="set-w2" type="number" className="input" value={form.wholesaleTier2Percent} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, wholesaleTier2Percent: Number(e.target.value) }))} /></div>
              <div><label htmlFor="set-w3" className="field-label">Опт тир 3, %</label><input id="set-w3" type="number" className="input" value={form.wholesaleTier3Percent} disabled={!isOwner} onChange={(e) => setForm((f) => ({ ...f, wholesaleTier3Percent: Number(e.target.value) }))} /></div>
            </div>
          </div>
          <button type="button" className="btn btn-accent" disabled={!isOwner} onClick={() => void onAct(() => apiJson("/api/admin/settings", { method: "PATCH", body: JSON.stringify(form) }), "Настройки сохранены")}>Сохранить настройки</button>
          <button type="button" className="btn btn-ghost" onClick={() => void onAct(() => apiJson("/api/admin/telegram-test", { method: "POST", body: "{}" }), "Тестовое сообщение отправлено (или записано в демо-лог)")}>
            Тестовое Telegram-уведомление
          </button>
        </div>
      </div>
      <div className="card p-5">
        <h3 className="flex items-center gap-2 font-bold"><Users size={19} strokeWidth={1.5} aria-hidden />Сотрудники</h3>
        <ul className="mt-3 space-y-2 text-sm">
          {data.admins.map((a) => <li key={a.email}><strong>{a.name}</strong> · {a.email} · {a.role}</li>)}
        </ul>
        {isOwner ? (
          <div className="mt-5 grid gap-3">
            <div><label htmlFor="staff-email" className="field-label">Email сотрудника</label><input id="staff-email" type="email" className="input" value={staff.email} onChange={(e) => setStaff((v) => ({ ...v, email: e.target.value }))} /></div>
            <div><label htmlFor="staff-name" className="field-label">Имя</label><input id="staff-name" className="input" value={staff.name} onChange={(e) => setStaff((v) => ({ ...v, name: e.target.value }))} /></div>
            <div><label htmlFor="staff-role" className="field-label">Роль</label>
              <select id="staff-role" className="input" value={staff.role} onChange={(e) => setStaff((v) => ({ ...v, role: e.target.value as "OWNER" | "MANAGER" }))}>
                <option value="MANAGER">Менеджер</option><option value="OWNER">Владелец</option>
              </select>
            </div>
            <div><label htmlFor="staff-pass" className="field-label">Пароль (от 8 символов)</label><input id="staff-pass" type="password" className="input" value={staff.password} onChange={(e) => setStaff((v) => ({ ...v, password: e.target.value }))} /></div>
            <button type="button" className="btn btn-dark" onClick={() => void onAct(() => apiJson("/api/admin/staff", { method: "POST", body: JSON.stringify(staff) }), "Сотрудник создан")}>Добавить сотрудника</button>
          </div>
        ) : <p className="mt-3 text-sm text-ink2">Создавать сотрудников может только владелец.</p>}
        <PickupPointsBlock points={data.pickupPoints} onAct={onAct} />
        <div className="mt-6 border-t border-line pt-4">
          <h4 className="font-bold">Юридические страницы</h4>
          <p className="mt-1 text-sm text-ink2">Шаблоны оферты, политики и доставки лежат в базе (таблица Page) и помечены плашкой «Проверьте у юриста». Редактируйте их в CMS-разделе продакшена.</p>
          <p className="mt-2 text-sm">
            <Link href="/offer" className="font-semibold text-accent hover:underline">Оферта</Link> ·{" "}
            <Link href="/privacy" className="font-semibold text-accent hover:underline">Конфиденциальность</Link> ·{" "}
            <Link href="/consent" className="font-semibold text-accent hover:underline">Согласие</Link> ·{" "}
            <Link href="/delivery" className="font-semibold text-accent hover:underline">Доставка и возврат</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function PromosTab({ onAct }: { onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [type, setType] = useState<"PERCENT" | "FIXED" | "FREESHIP">("PERCENT");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("");
  const [list, setList] = useState<Array<{ code: string; type: string; value: number; minOrderRub?: number; active: boolean }>>([]);
  useEffect(() => {
    apiJson<{ promos: typeof list }>("/api/admin/promos").then((r) => setList(r.promos)).catch(() => undefined);
  }, []);
  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-2" aria-label="Промокоды">
      <div className="card p-5">
        <h3 className="font-bold">Создать промокод (OWNER)</h3>
        <div className="mt-4 grid gap-3">
          <div><label htmlFor="promo-code" className="field-label">Код</label><input id="promo-code" className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SEASON15" /></div>
          <div><label htmlFor="promo-type" className="field-label">Тип</label>
            <select id="promo-type" className="input" value={type} onChange={(e) => setType(e.target.value as "PERCENT" | "FIXED" | "FREESHIP")}>
              <option value="PERCENT">Процент скидки</option><option value="FIXED">Фиксированная скидка, ₽</option><option value="FREESHIP">Бесплатная доставка</option>
            </select>
          </div>
          <div><label htmlFor="promo-value" className="field-label">Значение</label><input id="promo-value" type="number" className="input" value={value} onChange={(e) => setValue(e.target.value)} /></div>
          <div><label htmlFor="promo-min" className="field-label">Минимум заказа, ₽</label><input id="promo-min" type="number" className="input" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} /></div>
          <button type="button" className="btn btn-accent" onClick={() => void onAct(async () => {
            const r = await apiJson("/api/admin/promos", { method: "POST", body: JSON.stringify({ code, type, value: Number(value), minOrderRub: minOrder ? Number(minOrder) : undefined, active: true }) });
            const fresh = await apiJson<{ promos: typeof list }>("/api/admin/promos");
            setList(fresh.promos);
            return r;
          }, "Промокод создан")}>Создать</button>
        </div>
      </div>
      <div className="card p-5">
        <h3 className="font-bold">Существующие промокоды</h3>
        <ul className="mt-3 space-y-2 text-sm">
          {list.map((p) => (
            <li key={p.code} className="flex justify-between border-b border-line pb-2">
              <span><strong className="tnum">{p.code}</strong> · {p.type} · {p.value}{p.minOrderRub ? ` · от ${formatPrice(p.minOrderRub)}` : ""}</span>
              <span className={p.active ? "text-success" : "text-accent"}>{p.active ? "Активен" : "Выключен"}</span>
            </li>
          ))}
          {list.length === 0 && <li className="text-ink2">Не удалось загрузить список (войдите заново).</li>}
        </ul>
      </div>
    </section>
  );
}


function PickupPointsBlock({ points, onAct }: { points: PickupPoint[]; onAct: (fn: () => Promise<unknown>, msg: string) => Promise<void> }) {
  const [form, setForm] = useState({ city: "Воркута", name: "", address: "", note: "", active: true });
  return (
    <div className="mt-6 border-t border-line pt-4">
      <h4 className="font-bold">Пункты выдачи и самовывоза</h4>
      <p className="mt-1 text-sm text-ink2">Новые города добавляются здесь без кода. Неактивные шаблоны (Сыктывкар, Москва, Санкт-Петербург) включаются одной кнопкой.</p>
      <ul className="mt-3 space-y-2 text-sm">
        {[...points].sort((a, b) => a.sort - b.sort).map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line pb-2">
            <span><strong>{p.city}</strong> — {p.name} <span className="text-ink2">· {p.address}</span> {!p.active && <span className="font-semibold text-accent">(выключена)</span>}</span>
            <button
              type="button"
              className="btn btn-ghost shrink-0 !px-3"
              onClick={() => void onAct(() => apiJson("/api/admin/pickup-points", { method: "PATCH", body: JSON.stringify({ id: p.id, active: !p.active }) }), p.active ? "Точка выключена" : "Точка включена")}
            >
              {p.active ? "Выключить" : "Включить"}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-3">
        <div>
          <label htmlFor="pp-city" className="field-label">Город</label>
          <input id="pp-city" className="input" list="pp-city-list" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
          <datalist id="pp-city-list">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        </div>
        <div><label htmlFor="pp-name" className="field-label">Название точки</label><input id="pp-name" className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Фирменный магазин" /></div>
        <div><label htmlFor="pp-address" className="field-label">Адрес</label><input id="pp-address" className="input" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="г. Воркута, ул. Ленина, 49" /></div>
        <div><label htmlFor="pp-note" className="field-label">Примечание</label><input id="pp-note" className="input" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} /></div>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-[#9B2D3A]" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} /> Активна сразу
        </label>
        <button type="button" className="btn btn-dark" onClick={() => void onAct(() => apiJson("/api/admin/pickup-points", { method: "POST", body: JSON.stringify(form) }), "Точка выдачи добавлена")}>Добавить точку</button>
      </div>
    </div>
  );
}
