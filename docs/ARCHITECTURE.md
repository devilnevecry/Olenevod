# Архитектура

## Монорепозиторий (npm workspaces)

| Пакет | Роль |
|---|---|
| `apps/web` | Next.js: витрина, кабинет, `/admin`, API-роуты |
| `apps/bot` | Telegram-бот на grammY (polling в dev, webhook в проде) |
| `apps/worker` | node-cron: резервы, низкие остатки, «снова в наличии» |
| `packages/core` | Единое ядро: каталог, цены, промокоды, резерв, автомат статусов, провайдеры доставки/оплаты, уведомления |
| `packages/db` | Prisma-схема PostgreSQL, сид, атомарный резерв на SQL |

## Ядро и хранилище

`Store` в `packages/core` реализует все правила поверх интерфейса данных.
Две реализации контракта резерва:

1. **Демо (zero-key, без БД)** — in-memory `Store` с сидом из
   `seed-data.ts` (21 товар). Резерв — синхронная условная операция
   «проверить `onHand - reserved >= qty` и увеличить `reserved`»,
   сериализованная по вариантам; все строки заказа резервируются целиком
   или не резервируется ни одна.
2. **Продакшен (Postgres)** — `reserveStockAtomic` в `packages/db`:
   один транзакционный условный `UPDATE ... WHERE "onHand" - reserved >= qty`
   на строку плюс запись в `StockMovement`. Семантика идентична демо.

Переключение — по `DATABASE_URL`: без базы сайт и бот работают на демо-хранилище,
с базой применяется Prisma-схема из `packages/db/prisma/schema.prisma`
(модели `Product/Variant/StockMovement/Order/OrderEvent/PromoCode/
DeliveryZone/StaffUser/...`).

## Жизненный цикл заказа

`NEW → AWAITING_PAYMENT → PAID → PACKING → SHIPPED → DELIVERED`
(+ `CANCELLED`, `REFUNDED` по автомату в `state-machine.ts`).
Создание заказа резервирует товар (TTL из настроек, по умолчанию 30 мин).
Оплата или подтверждение COD коммитит резерв (`onHand` и `reserved` уменьшаются,
движение `SALE`). Воркер освобождает просроченные резервы и отменяет
неоплаченные заказы. Каждое действие пишется в `OrderEvent`.

## Провайдеры (все — с fallback)

- Доставка: `zones` (тарифы по зонам из настроек), `pickup`, `cdek`
  (реальный API при заданных `CDEK_*`, иначе зоны).
- Оплата: `demo`, `cod`, `invoice`, `yookassa` (реальный API при
  `YOOKASSA_*`, иначе демо; webhook подтверждает заказ и коммитит резерв).
- Адреса: DaData-подсказки при `DADATA_API_KEY`, иначе ручной ввод / пустой ответ.
- Уведомления: Telegram Bot API при токене, иначе демо-лог; SMTP-аналогично
  помечается как демо при пустом `SMTP_HOST`.

## Безопасность

- Пароли персонала: Argon2id для новых паролей; сид-аккаунты демо — scrypt
  из ядра (верификатор принимает оба формата). Сессия — `httpOnly`-cookie,
  `SameSite=Lax`, CSRF-токен в отдельной cookie обязателен для всех
  не-GET админских запросов, rate-limit на логин и оформление.
- Валидация входных данных — zod на всех API; заголовки CSP/X-Frame-Options/
  nosniff в `next.config.ts`; SQL — только параметризованные запросы Prisma.
- Роли: `OWNER` (настройки, сотрудники, промокоды) и `MANAGER` (заказы, склад, каталог).

## Фронтенд

Дизайн-токены строго из AGENTS.md §4 (палитра `#FBFBF9/#0B0B0C/#9B2D3A`,
контейнер 1200px, хедер 52px, пилюльные кнопки, цели касания ≥44px,
только `transform/opacity`-анимации с уважением к `prefers-reduced-motion`).
Иконки — только lucide-react, эмодзи в UI нет. Шрифт — self-hosted
`@fontsource-variable/inter`. Клиентские компоненты импортируют ядро только
через подпути `@venison/core/pricing|seed-data|state-machine|types` —
серверные модули с `node:crypto` в клиентский бандл не попадают.
