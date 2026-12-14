# Замена данных владельца (чек-лист)

Всё нижеперечисленное живёт в настройках/базе, а не в коде. После замены
перезапустите `web` (и при необходимости пересейте демо-данные).

## Реквизиты и контакты (`/admin` → «Настройки» или таблица `Setting`)

- [x] Бренд (`brand`) — «Оленевод» (ПСК «Оленевод», Воркута)
- [ ] Юридическое название (`legalName`)
- [x] ИНН 1103011461, ОГРН 1021100812017, КПП 110301001, ОКПО 00172066 (ПСК «Оленевод»)
- [x] Производственный адрес: 169905, Республика Коми, г. Воркута, ул. Оленьсовхозная, д. 8
- [ ] Телефон и email — **заглушки** `+7 (800) 000-00-00`, `hello@olenevod.example`: заменить на реальные в `/admin` → «Настройки»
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
- [ ] Промокоды — `/admin` → «Промокоды» (демо: `OLENEVOD10`, `FIRST500`, `FREESHIP`)
- [ ] Зоны доставки и тарифы — `DeliveryZone` / сид `DELIVERY_ZONES`
- [ ] Отзывы и FAQ — сид `REVIEWS` / `FAQ_ITEMS`, затем таблица `Review`/`FaqItem`
- [ ] Юридические страницы — **проверить у юриста** (`/info/offer` и др., плашка на страницах)

## После замены

- [ ] `npm run lint && npm run typecheck && npm test && npm run build`
- [ ] `npm run e2e` и `npm run screenshots` (обновить скриншоты в README)
- [ ] Тестовый заказ: сайт → оплата → админка → бот персоналу

## Прод-запуск: что уже заполнено, что осталось

- [x] Реквизиты ПСК «Оленевод», адрес производства, 3 воркутинских точки выдачи + неактивные шаблоны (Сыктывкар/Москва/СПб) — `/admin` → «Настройки» → «Пункты выдачи»
- [x] Соцсети: ВК `vk.com/public98396481`, Telegram-канал `t.me/olenevod_vorkuta`, бот `t.me/olenevod_shop_bot`; MAX/Дзен/Rutube — пустые слоты (скрыты, пока не заполнены)
- [ ] Реальные телефон и email (см. выше)
- [ ] Уведомление оператора ПДн в РКН: **pd.rkn.gov.ru** — подать до публичного запуска
- [ ] ЮKassa: `PAYMENT_MODE=yookassa` + `YOOKASSA_SHOP_ID/SECRET_KEY` в `.env` или `/admin`; методы СБП/SberPay/T-Pay включаются в кабинете ЮKassa
- [ ] Нажать Start в боте `@olenevodVRK_bot` с админ-аккаунта (иначе Telegram не даст боту писать первым — «chat not found»)
- [ ] Фото товаров по `docs/PHOTOS_TODO.md`
- [ ] Юристу: проверить `/offer`, `/privacy`, `/consent`, `/delivery`
