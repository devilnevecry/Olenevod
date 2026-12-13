![Оленевод — оленина из Воркуты](docs/banner.svg)

# ПСК «Оленевод» — магазин оленины (сайт + Telegram-бот)

Официальная витрина производственного сельскохозяйственного кооператива «Оленевод» (Воркута): ИНН 1103011461, ОГРН 1021100812017.

Интернет-магазин оленины с доставкой по России: замороженное мясо в термобоксах,
деликатесы, подарочные наборы. Один и тот же каталог, корзина и заказы работают
на сайте, в Telegram-боте и в админке — через общее ядро `packages/core`.

**Демо-режим работает без единого ключа:** ЮKassa, СДЭК, DaData, SMTP и
Telegram отключаются gracefully, если ключи не заданы, — магазин, корзина,
оформление и демо-оплата продолжают работать локально.

## Быстрый старт

```bash
cp .env.example .env        # значения по умолчанию подходят для локального демо
npm install
npm run build -w @venison/core
npm run dev                 # сайт: http://localhost:3000
```

Демо-доступ в админку (`/admin`):

| Роль | Email | Пароль |
|---|---|---|
| OWNER | `owner@taiga.local` | `change-me-please-123` |
| MANAGER | `manager@taiga.local` | `manager-change-me-123` |

> В продакшене обязательно смените пароли (переменные `ADMIN_PASSWORD` и
> `SESSION_SECRET` в `.env`). Админка покажет предупреждение, пока стоят
> значения по умолчанию.

Docker (Postgres + web + bot + worker):

```bash
cp .env.example .env
docker compose up -d --build
curl http://localhost:3000/api/health
```

## Что внутри

```mermaid
flowchart LR
  Web["apps/web<br/>Next.js — витрина и /admin"] --> Core["packages/core<br/>каталог, цены, резерв, заказы"]
  Bot["apps/bot<br/>grammY"] --> Core
  Worker["apps/worker<br/>node-cron"] --> Core
  Core --> DB["packages/db<br/>Prisma + PostgreSQL"]
  Core --> Demo["Демо-хранилище<br/>(без БД, zero-key)"]
  Core --> Ext["ЮKassa / СДЭК / DaData<br/>(по ключам, с fallback)"]
```

- **Витрина**: главная со сторителлингом «От тундры до вашей кухни», выбор города в шапке (167 городов), каталог с
  фильтрами и поиском, карточки товаров с КБЖУ, корзина (панель + страница),
  оформление с валидацией телефона `+7`, промокодами и расчётом доставки/ETA,
  отслеживание заказа по секретной ссылке, кабинет с входом по коду из Telegram.
- **Склад и заказы**: атомарный резерв при создании заказа (TTL 30 минут),
  подтверждение при оплате, освобождение воркером по TTL, журнал движений
  (`RECEIPT/SALE/RESERVE/RELEASE/WRITE_OFF/ADJUSTMENT/RETURN`) и событий заказа.
  Конкурентный тест: 50 параллельных оформлений на 10 шт. — ровно 10 успехов.
- **Админка `/admin`**: заказы со сменой статусов и трек-номером, упаковочный
  лист для печати, быстрые операции склада (+1/−1, приход, списание,
  инвентаризация, CSV импорт/экспорт), каталог и КБЖУ, загрузка фото (WebP),
  промокоды, настройки магазина и реквизиты, роли сотрудников, аудит.
- **Telegram-бот**: каталог, варианты, корзина, оформление, демо-оплата,
  заказы и повтор, лист ожидания, вход на сайт по deep-link `login_<token>`;
  для персонала — `/orders`, `/stock`, `/today` и кнопки смены статуса.
- **Воркер**: истёкшие резервы — каждую минуту, низкие остатки с дедупликацией —
  каждые 15 минут, уведомления «снова в наличии» — каждые 5 минут.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | сайт в разработке |
| `npm run dev:bot` / `dev:worker` | бот / воркер |
| `npm run lint` | ESLint по вебу |
| `npm run typecheck` | TypeScript по всем воркспейсам |
| `npm test` | unit-тесты ядра, бота и воркера (Vitest) |
| `npm run build` | сборка core → bot → worker → web |
| `npm run e2e` | Playwright: покупки, кабинет, админка, адаптив 320–1920 |
| `npm run screenshots` | скриншоты витрины в `docs/screenshots` |
| `make docker-up` | Docker Compose целиком |

## Скриншоты

![Главная](docs/screenshots/home-desktop-1280.png)
![Каталог](docs/screenshots/catalog-desktop-1280.png)
![Карточка товара](docs/screenshots/product-desktop-1280.png)
![Корзина](docs/screenshots/cart-desktop-1280.png)

## Документация

- [Архитектура](docs/ARCHITECTURE.md)
- [Персональные данные: передача и хранение](docs/PERSONAL_DATA.md)
- [Развёртывание](docs/DEPLOY.md)
- [Гид по админке](docs/ADMIN_GUIDE.md)
- [Telegram-бот](docs/BOT.md)
- [Замена данных владельца](docs/CUSTOMIZATION.md)
- [Решения](docs/DECISIONS.md) · [Прогресс и проверки](docs/PROGRESS.md) · [Публикация](docs/PUBLISH.md)

## Стек

Next.js 15 (App Router, TypeScript strict) · Tailwind CSS · motion ·
grammY · node-cron · Prisma + PostgreSQL · zod · react-hook-form ·
lucide-react · sharp · Vitest · Playwright. Шрифт Inter Variable (Cyrillic)
самостоятельно, без внешних CDN.

Лицензия: все права защищены (см. `LICENSE`).
