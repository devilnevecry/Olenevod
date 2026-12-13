import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { DemoPayButton } from "./DemoPayButton";

export default async function CheckoutSuccessPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string; demo?: string; order?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-container px-4 py-20 md:py-28">
      <div className="card mx-auto max-w-[640px] p-10 text-center">
        <CheckCircle2 size={52} strokeWidth={1.5} aria-hidden className="mx-auto text-success" />
        <h1 className="mt-5 text-3xl font-bold">Заказ принят</h1>
        <p className="prose-measure mx-auto mt-3 leading-relaxed text-ink2">
          Товар зарезервирован на складе. Сохраните ссылку на отслеживание — по ней виден статус заказа без входа в кабинет.
        </p>
        {sp.token && (
          <div className="mt-6">
            <DemoPayButton token={sp.token} />
            <p className="mt-5">
              <Link href={`/track/${sp.token}`} className="btn btn-accent">Отследить заказ</Link>
            </p>
          </div>
        )}
        <p className="mt-6 text-sm"><Link href="/catalog" className="inline-flex min-h-[44px] items-center font-semibold text-accent hover:underline">Вернуться в каталог</Link></p>
      </div>
    </div>
  );
}
