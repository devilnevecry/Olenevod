import { AccountClient } from "./AccountClient";

export default function AccountPage() {
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "olenevod_shop_bot";
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="mb-3 text-3xl font-bold md:text-4xl">Личный кабинет</h1>
      <p className="prose-measure mb-8 text-ink2">Вход без пароля: одноразовый код подтверждает номер телефона в Telegram-боте. Там же — заказы, адреса и повтор покупок.</p>
      <AccountClient botUsername={botUsername} />
    </div>
  );
}
