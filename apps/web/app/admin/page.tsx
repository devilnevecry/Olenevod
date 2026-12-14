import { AdminClient } from "./AdminClient";

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-container px-4 py-12 md:py-16">
      <h1 className="mb-2 text-3xl font-bold md:text-4xl">Админка «Оленевод»</h1>
      <p className="prose-measure mb-8 text-ink2">Заказы, склад, каталог и настройки магазина. Работает на том же ядре, что и Telegram-бот.</p>
      <AdminClient />
    </div>
  );
}
