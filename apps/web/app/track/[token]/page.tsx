import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageCheck } from "lucide-react";
import { getStore } from "@/lib/store";
import { ORDER_STATUS_LABELS, formatPrice, type OrderStatus } from "@venison/core";

export const dynamic = "force-dynamic";

const FLOW: OrderStatus[] = ["NEW", "AWAITING_PAYMENT", "PAID", "PACKING", "SHIPPED", "DELIVERED"];

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = getStore().getOrderByToken(token);
  if (!order) notFound();

  const stepIndex = FLOW.indexOf(order.status);
  const isTerminal = order.status === "CANCELLED" || order.status === "REFUNDED";

  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <p className="flex items-center gap-2 text-sm font-medium text-ink2"><PackageCheck size={18} strokeWidth={1.5} aria-hidden /> Отслеживание по секретной ссылке</p>
      <h1 className="mt-2 text-3xl font-bold md:text-4xl">Заказ {order.number}</h1>
      <p className="mt-2 text-ink2">Статус: <strong className="text-ink">{ORDER_STATUS_LABELS[order.status]}</strong>{order.trackingNumber ? <> · Трек-номер: <span className="tnum">{order.trackingNumber}</span></> : null}</p>

      {!isTerminal && (
        <ol className="mt-10 flex flex-wrap gap-2" aria-label="Этапы заказа">
          {FLOW.map((s, i) => (
            <li key={s} className={`flex min-h-[44px] items-center rounded-full border px-4 text-sm font-semibold ${i <= stepIndex ? "border-accent bg-accent text-white" : "border-line bg-white text-ink2"}`} aria-current={s === order.status ? "step" : undefined}>
              {ORDER_STATUS_LABELS[s]}
            </li>
          ))}
        </ol>
      )}
      {isTerminal && <p className="mt-6 rounded-xl bg-bgalt px-5 py-4 font-medium text-accent">Заказ завершён со статусом «{ORDER_STATUS_LABELS[order.status]}». Если это ошибка — напишите нам, восстановим резерв при наличии товара.</p>}

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-6" aria-labelledby="track-lines">
          <h2 id="track-lines" className="text-lg font-bold">Состав заказа</h2>
          <ul className="mt-4 divide-y divide-line">
            {order.lines.map((l, idx) => (
              <li key={idx} className="flex justify-between gap-4 py-3">
                <span>{l.productName} ({l.label}) × <span className="tnum">{l.qty}</span></span>
                <span className="tnum">{formatPrice(l.qty * l.unitPriceRub)}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink2">Адрес: {order.address}</p>
          {order.comment && <p className="mt-1 text-sm text-ink2">Комментарий: {order.comment}</p>}
        </section>
        <aside className="card p-6" aria-label="Итоги заказа">
          <h2 className="text-lg font-bold">Итоги</h2>
          <dl className="tnum mt-4 space-y-2 text-[15px]">
            <div className="flex justify-between"><dt>Товары</dt><dd>{formatPrice(order.subtotalRub)}</dd></div>
            {order.discountRub > 0 && <div className="flex justify-between text-success"><dt>Скидка{order.promoCode ? ` (${order.promoCode})` : ""}</dt><dd>−{formatPrice(order.discountRub)}</dd></div>}
            <div className="flex justify-between"><dt>Доставка</dt><dd>{order.deliveryRub === 0 ? "Бесплатно" : formatPrice(order.deliveryRub)}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Итого</dt><dd>{formatPrice(order.totalRub)}</dd></div>
          </dl>
          <h3 className="mt-6 font-semibold">История</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink2">
            {order.events.map((e) => (
              <li key={e.id}>{e.action} · <span className="tnum">{new Date(e.createdAt).toLocaleString("ru-RU")}</span></li>
            ))}
          </ul>
        </aside>
      </div>
      <p className="mt-8 text-sm"><Link href="/catalog" className="inline-flex min-h-[44px] items-center font-semibold text-accent hover:underline">В каталог</Link></p>
    </div>
  );
}
