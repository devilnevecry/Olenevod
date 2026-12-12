import { notFound, redirect } from "next/navigation";
import { getStore } from "@/lib/store";
import { getSession } from "@/lib/session";
import { formatPrice } from "@venison/core";
import { PrintButton } from "../../PrintButton";

export const dynamic = "force-dynamic";

export default async function PackingSlipPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/admin");
  const { id } = await params;
  const order = getStore().orders.find((o) => o.id === id);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-[800px] px-4 py-10">
      <div className="no-print mb-6 flex gap-3">
        <PrintButton />
      </div>
      <h1 className="text-2xl font-bold">Упаковочный лист · Заказ {order.number}</h1>
      <p className="mt-2 text-sm">Покупатель: {order.customerName} · {order.customerPhone}</p>
      <p className="text-sm">Адрес: {order.address}</p>
      <p className="text-sm">Доставка: {order.deliveryProvider} · Оплата: {order.paymentProvider}</p>
      {order.trackingNumber && <p className="mt-1 text-sm">Трек-номер: {order.trackingNumber}</p>}
      <table className="mt-6 w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b-2 border-ink">
            <th className="py-2 pr-4">Товар</th><th className="py-2 pr-4">Артикул</th><th className="py-2 pr-4">Кол-во</th><th className="py-2">Сумма</th>
          </tr>
        </thead>
        <tbody>
          {order.lines.map((l, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-2 pr-4">{l.productName} ({l.label})</td>
              <td className="py-2 pr-4">{l.variantId.slice(0, 8)}</td>
              <td className="tnum py-2 pr-4">{l.qty}</td>
              <td className="tnum py-2">{formatPrice(l.qty * l.unitPriceRub)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tnum mt-4 text-right font-bold">Итого: {formatPrice(order.totalRub)}</p>
      <p className="mt-8 text-sm text-ink2">Холодовая цепь: термобокс + хладагенты. Проверьте температуру перед отправкой. Подпись сборщика: ____________</p>
    </div>
  );
}
