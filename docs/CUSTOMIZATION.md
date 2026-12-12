# Замена данных владельца (чек-лист)

Всё нижеперечисленное живёт в настройках/базе, а не в коде. После замены
перезапустите `web` (и при необходимости пересейте демо-данные).

## Реквизиты и контакты (`/admin` → «Настройки» или таблица `Setting`)

- [ ] Бренд (`brand`) — сейчас «Тайга»
- [ ] Юридическое название (`legalName`)
- [ ] ИНН / ОГРН (`inn`, `ogrn`) — сейчас заглушки `7700000000` / `1027700000000`
- [ ] Адрес, телефон, email — сейчас `+7 (800) 000-00-00`, `hello@taiga.example`
- [ ] Порог бесплатной доставки, TTL резерва, порог низких остатков
- [ ] ID Яндекс.Метрики (пусто — метрики нет; подключается после согласия)

## Ключи внешних сервисов (`.env`)

- [ ] `YOOKASSA_SHOP_ID` / `YOOKASSA_SECRET_KEY` / `YOOKASSA_RETURN_URL`
- [ ] `CDEK_API_URL` / `CDEK_CLIENT_ID` / `CDEK_CLIENT_SECRET`
- [ ] `DADATA_API_KEY`
- [ ] `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `BOT_ADMIN_IDS`, `BOT_WEBHOOK_SECRET`
- [ ] `ADMIN_EMAIL` / `ADMIN_PASSWORD`, `SESSION_SECRET` — сменить обязательно
- [ ] `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`

## Каталог и контент

- [ ] Товары, цены, артикулы, КБЖУ — `/admin` → «Каталог» (или сид `packages/core/src/seed-data.ts` + `npm run seed`)
- [ ] Фото товаров — по списку `docs/PHOTOS_TODO.md`, загрузка в `/admin` (WebP в `public/uploads`)
- [ ] Промокоды — `/admin` → «Промокоды» (демо: `TAIGA10`, `FIRST500`, `FREESHIP`)
- [ ] Зоны доставки и тарифы — `DeliveryZone` / сид `DELIVERY_ZONES`
- [ ] Отзывы и FAQ — сид `REVIEWS` / `FAQ_ITEMS`, затем таблица `Review`/`FaqItem`
- [ ] Юридические страницы — **проверить у юриста** (`/info/offer` и др., плашка на страницах)

## После замены

- [ ] `npm run lint && npm run typecheck && npm test && npm run build`
- [ ] `npm run e2e` и `npm run screenshots` (обновить скриншоты в README)
- [ ] Тестовый заказ: сайт → оплата → админка → бот персоналу
