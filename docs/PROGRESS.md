# Прогресс сборки и настоящие результаты проверок

Сборка выполнена в одну сессию по AGENTS.md (этапы 1–5), без остановок
на подтверждение. Ниже — фактические выходы команд на этой машине:
Node `v26.13.0`, npm `11.20.0`, Docker `29.9.3`, `gh` авторизован
(`devilnevecry`). Все падавшие шаги сначала чинились по логу, затем
перепроверялись; «зелёные» результаты без запуска не заявлялись.

## Этап 1 — Foundation & Core

- Монорепозиторий: `apps/web`, `apps/bot`, `apps/worker`, `packages/core`, `packages/db`.
- Версии зафиксированы по реестру (`npm view`): Next 15.5.9, React 19.1.0,
  Prisma 6.19.3, Vitest 3.2.4, grammY 1.36.3, zod 3.24.2, ESLint 9.32.0 и др.
- `npm install` → `added 473 packages`. Предупреждение `argon2@0.43.0 deprecated`
  исправлено подъёмом до 0.43.1.
- Ядро: атомарный резерв/коммит/освобождение, движения склада, автомат статусов,
  прайсинг и промокоды, провайдеры zones/pickup/cdek и demo/cod/invoice/yookassa
  с fallback, DaData, Notifier, rate-limiter, scrypt/auth, CSV.
- Сид: 5 категорий, 21 товар (1–3 варианта, КБЖУ, составы, сроки, партии),
  4 промокода, 7 зон доставки, 4 отзыва, 5 FAQ, 3 юр. шаблона (с пометкой
  «для юриста»), OWNER/MANAGER. Prisma-схема — 17 моделей.

```
$ npm run build -w @venison/core
> tsc -p tsconfig.json        # OK
```

## Этап 2–3 — Витрина, админка, бот, воркер

- Витрина: главная (hero, сторителлинг «От тундры до вашей кухни» 4 шага,
  категории, популярное, холодовая цепь, КБЖУ, отзывы, FAQ), каталог
  (поиск/фильтры/сортировка/пагинация), карточка товара (варианты, КБЖУ,
  лист ожидания), корзина-«drawer» + `/cart`, checkout (`+7`, промо, ETA,
  согласия, DaData-подсказки), успех, отслеживание по токену, кабинет
  (код из Telegram + dev-подтверждение), `/info/*`, 404/500, cookie-баннер,
  sitemap/robots/OG/JSON-LD.
- Админка: логин с rate-limit, заказы + трек-номер + упаковочный лист,
  склад (+1/−1, приход, списание, инвентаризация, CSV импорт/экспорт,
  история движений), каталог/КБЖУ + загрузка фото (sharp → WebP),
  настройки (OWNER), промокоды, сотрудники, аудит, тест Telegram.
- Бот (grammY): покупки, login deep-link, персонал `/orders /stock /today`,
  демо-оплата, повтор заказа; воркер: TTL-резервы, low-stock с dedup, back-in-stock.

## Этап 4 — Интеграции и hardening

- Провайдеры за env-флагами с fallback покрыты контрактными тестами:
  CDEK/ЮKassa без ключей честно откатываются на zones/demo, DaData без ключа → `[]`.
- `packages/db`: `reserveStockAtomic` переписан в один условный UPDATE
  (первая версия с двойной корректировкой признана запутанной и заменена).
- `prisma validate` → `The schema at packages\db\prisma\schema.prisma is valid`,
  `prisma generate` → Client v6.19.3 сгенерирован.
- Пароли персонала: Argon2id для новых + scrypt-совместимый верификатор (см. DECISIONS №3).
- CSP и security-заголовки, CSRF на всех не-GET админских запросах (проверено smoke: без токена `401`), rate-limit логина/оформления.
- A11y-аудит (`node scripts/a11y-audit.mjs`, Chromium, 375px) — до правок:
  кнопки без имени 0, img без alt 0; мелкие цели: футер-ссылки h=32,
  заголовки карточек h=20, крошки h=17. Исправлено до ≥44px. После правок —
  пусто везде, кроме нативного чекбокса фильтра каталога (24px внутри
  44px-лейбла; лейбл — фактическая цель касания).

## Этап 5 — Проверки (настоящие выходы)

### Unit-тесты

```
$ npm test
 ✓ packages/core/tests/providers.test.ts (6 tests)
 ✓ packages/core/tests/concurrency.test.ts (3 tests)
 ✓ apps/worker/tests/jobs.test.ts (3 tests)
 ✓ apps/bot/tests/bot.test.ts (5 tests)
 ✓ packages/core/tests/pricing-state.test.ts (7 tests)
 Test Files  5 passed (5)
      Tests  24 passed (24)
```

Ключевой тест: 50 параллельных оформлений на 10 ед. → ровно 10 успехов,
`reserved=10`, остаток не уходит в минус, журнал — ровно 10 `RESERVE`.

### Lint / typecheck

- Первый lint: 4 warnings (unused var, anonymous exports ×2, лишняя директива) → исправлено → `0 errors, 0 warnings`.
- Первый typecheck падал на боте (грамми-типы контекста и `callback_data`
  у URL-кнопок) → адаптер `toCtx` через мягкий структурный тип и опциональный
  `callback_data` → `npm run typecheck` по всем воркспейсам OK, отдельно
  `@venison/db` — OK.

### Сборка веба

Первый `npm run build` упал: клиентские компоненты тянули баррель
`@venison/core` с `node:crypto` (`UnhandledSchemeError`). Лечение —
подпути-экспорты ядра (`pricing/seed-data/state-machine/types/csv`) и
переключение клиентских импортов (включая `CartDrawer`, найден вторым
падением). Итог: сборка OK, 58 маршрутов (21 товар — force-dynamic, хотя список generateStaticParams задан).

### E2E (Playwright, настоящий Chromium)

`npx playwright install chromium` на этой машине превысил 10 минут
(headless-shell не скачался) — конфиги научились брать локальный билд
Chromium; в CI установка стандартная. Первый прогон: 7/8 — тест оформления
кликнул ссылку оферты вместо чекбокса (видно в `error-context.md`:
«Нужно принять оферту»); селектор заменён на `getByRole("checkbox")`.

```
$ npm run e2e
  ✓ home: hero, categories, popular products
  ✓ catalog: filter by category and search
  ✓ product -> cart -> checkout -> tracking (demo order)
  ✓ out-of-stock waitlist form
  ✓ admin login shows orders tab
  ✓ account: phone code + dev confirm shows order history section
  ✓ responsive: no horizontal overflow at key widths   (320/375/768/1280/1920)
  ✓ keyboard: tab reaches interactive elements
  8 passed
```

Скриншоты (`npm run screenshots`): 8 PNG в `docs/screenshots`
(home/catalog/product/cart × desktop-1280/mobile-375), тела страниц —
настоящий рендер собранного приложения.

### API smoke (собранный сервер :3100)

```
health: {"ok":true,"service":"web","products":21,"orders":0}
/ -> 200, /catalog -> 200, /product/steak-medalion -> 200, /checkout -> 200,
/admin -> 200, /no-such-page -> 404   (CSP присутствует везде)
promo OLENEVOD10@4000 -> {"ok":true,"discountRub":400}
create order -> 201 {"number":"TG-000001","totalRub":4154}  (2×1980 −10% + 590)
bad phone -> 400, oversell (0 шт.) -> 409 "Недостаточно товара на складе"
admin login -> 200, cookie+csrf present
admin stock without csrf -> 401
admin csv export -> 200 "sku,onHand,reserved,available\nOL-STEAK-400,25,2,23..."
track page -> 200 contains order number
```

### Clean-clone Docker smoke (копия без node_modules/.next/dist)

```
cp .env.example .env
docker compose up -d --build db web     # db healthy, web healthy
curl localhost:3000/api/health          # {"ok":true,"products":21}
POST /api/orders (v4a ×1, demo)         # 201 TG-000001, totalRub 1880
GET /track/<token>                      # 200, номер заказа есть
docker compose up -d --build bot worker # bot: demo-exit 0 (без токена),
                                        # worker: "jobs scheduled ..."
docker compose down -v                  # чисто прибрано
```

## Известные ограничения (честно)

- Демо-хранилище в памяти: перезапуск `web`/`bot` сбрасывает runtime-данные;
  прод-путь — Postgres + Prisma (миграции `prisma migrate deploy`, сид `npm run seed`).
- Бот и воркер в демо используют своё in-memory ядро (общий контракт с вебом);
  при подключении БД оба переключаются на `packages/db`.
- Фото товаров — SVG-заглушки бренда; план съёмки — `docs/PHOTOS_TODO.md`.
- Юридические тексты — шаблоны с плашкой «Проверьте у юриста».
- Публикация на GitHub не выполнялась: имя было плейсхолдером
  `<REPO_NAME>`; команды — в `docs/PUBLISH.md`. Секретов в репозиторий не
  попадает: `.env` в `.gitignore`, в коде только env-плейсхолдеры.


## QA-проход 13.12.2026 (P0–P3)

Исправлено по QA-отчёту, включая: CSP без `unsafe-eval` только в production
(dev-гидратация работает, проверено против `npm run dev`); дедуп колбэков
бота с TTL 8 c (кнопки не «умирают», `pay:` идемпотентен); уведомления
админу в Telegram о заказах сайта и оплатах (best-effort, заказ не падает);
верификация вебхука ЮKassa перезапросом платежа (без ключей вебхук ничего
не меняет); кнопка «Подтвердить демо-оплату» на success-странице по
секретному токену заказа; код входа отдаётся только вне продакшена или под
`DEV_CONFIRM_ENABLED`, TTL кода 10 мин; `.dockerignore`, volume uploads и
build-args `NEXT_PUBLIC_*`; «Повторить заказ» на сайте реально кладёт в
корзину; `RESERVATION_TTL_MINUTES` сидит дефолт настроек; rate-limit на
waitlist/promo/demo-pay/webhook, `TRUST_PROXY` для X-Forwarded-For;
атомарный CSV-импорт и `RECEIPT` при создании товара; `Secure`-cookies в
продакшене и CSRF, привязанный к серверной сессии; домены Метрики в CSP;
`maxPrice=0` работает; health — только `{ok, service}`.

**Воркер в демо — декоративный:** у воркера собственный in-memory `Store`,
общих данных с сайтом/ботом нет (честный лог при старте). Реальная работа
джобов — после подключения Postgres (`packages/db`) для всех процессов.

## Прод-запуск 13.12.2026 — ПСК «Оленевод» (Воркута)

Выполнены все 10 блоков задания: клампинг остатков (UI+API+core), реальные реквизиты и точки выдачи, справочник 167 городов + калькулятор термодоставки, строгий телефон/санитизация, модуль HoReCa (от 15 кг, −12/−18/−25%, «Меркурий», счёт), ЮKassa одним шлюзом + `PAYMENT_MODE`, юр. страницы по 152-ФЗ (`/offer /privacy /consent /delivery`, 3 раздельных согласия), соцсети RU (ВК/Telegram; MAX/Дзен/Rutube — пустые слоты), SEO (метаданные, JSON-LD Organization/Product/Breadcrumb/FAQ, sitemap без админки, 167 страниц городов), бот с фото-карточками.

```
$ npm run lint        # 0 errors, 0 warnings (после фикса unused import в /horeca)
$ npm run typecheck   # все воркспейсы OK (по ходу пофикшены: дубль freeShippingFromRub в боте, tuple-тип оплаты, импорт TOP_CITY_NAMES)
$ npm test            # Test Files 8 passed, Tests 45 passed (строгий телефон, города, доставка, опт+ИНН, клампинг, фото бота, contact)
$ npm run build       # OK, маршруты incl. 167 × /delivery/<город> (SSG), /horeca, /contacts, /offer /privacy /consent
$ npm run e2e         # 15 passed (9.7s)
  ✓ stock clamp: UI caps at available and API rejects oversell with item detail
  ✓ Moscow retail order: city shipping, separate consents, promo, demo pay
  ✓ HoReCa inquiry for 25 kg creates lead and invoice link
  ✓ legal pages, sitemap, robots and JSON-LD carry ПСК requisites
  ✓ delivery city page for Moscow renders ETA and prices
  ✓ + все прежние тесты (headers CSP, каталог, заказ, кабинет, адаптив 320–1920, клавиатура)
```

Первый e2e-прогон: 11/15 — починены (а) клик теста по disabled «+», (б) промокод ниже минимума в сценарии Москвы (количество увеличено до 2), (в) переполнение хедера на 768px (навигация теперь lg-only), (г) декодирование кириллического slug города, (д) двойной знак ₽ в оптовой строке. Повторный прогон — 15/15.

### Живая проверка против поднятых сервисов

- Прод-сборка на :3100 (Playwright webServer): заказ Москва (1 кг × 2, промокод OLENEVOD10, термодоставка 1 340 ₽ за 1 кг в заказе на 2 390 ₽ из прежнего прогона, итог с бесплатным порогом — по калькулятору), демо-оплата доведена до PAID, страница отслеживания показывает статус и город.
- HoReCa: заявка «Ресторан Север», 25 кг → `B2B-00001`, скидка 12%, ссылка скачивания счёта отдаётся.
- API-оверселл: `qty=99` при наличии 2 → `409`, сообщение «Фарш нежный: запрошено 99 шт., в наличии максимум 2 шт.», резерв не создаётся.
- Postgres (изолированный контейнер, порт 55432 — на хосте 5432 занят нативным PG): `prisma db push` OK, `npm run seed` → `Seed complete: 21 products`; SQL-проверка: products=21, variants=26, pickup_points=6 (active=3), Setting inn=`1103011461`, staff=2.
- Telegram: sharp сгенерировал PNG карточки товара (18 626 байт) и баннера категории (24 365 байт); отправка через Bot API уперлась в `400 Bad Request: chat not found` — админ ещё не жал Start в `@olenevodVRK_bot`. В боте доставка фото покрыта тестами с фейковым транспортом (10 тестов бота зелёные), живая доставка заработает после Start.

## Прод-подготовка 16.12.2026 — Telegram-канал/бот, README, скрины

- Канал `@olenevod_shop` и бот `@olenevod_shop_bot` оформлены через Bot API: описания (сайт olenevod.ru + бот), аватар бота (формат `InputProfilePhoto` JSON+`attach://`), аватар и описание канала, один закрепляемый пост-знакомство (старые посты удалены; закреп — после включения боту права «Закрепление сообщений», `pinMessage` пока `404`).
- Бот: админ-композер `/post` (`BOT_ADMIN_IDS=6460171489` локально в `.env`): текст с сохранением форматирования (сущности Telegram → HTML), необязательные фото (в т.ч. фото+подпись одним сообщением) и кнопки-ссылки, предпросмотр, публикация в канал, `/cancel`. Фикс: подпись фото не теряется при публикации (регрессия покрыта тестом `buildChannelPost`).
- README: ссылки на сайт/канал/бота/ВК, пилотный режим и `DATA_FILE`, `/post` в описании бота, ссылка на `docs/telegram/POSTS.md`.
- Скрины `docs/screenshots` перегенерированы из свежей прод-сборки (2x); изменились 4 из 8 файлов.

```
$ npm run lint        # exit 0 (web eslint)
$ npm run typecheck   # web + bot + worker OK
$ npm test            # Test Files 11 passed, Tests 71 passed
$ npm run build       # OK (все воркспейсы, маршруты incl. 167 городов)
$ npm run e2e         # 16 passed (17.5s) против прод :3100
$ npm run screenshots # 8 файлов, SCREENSHOTS DONE
$ docker compose config --quiet   # exit 0
$ curl :3100/api/health, :3000/api/health   # оба 200 {"ok":true,"service":"web"}
CI run по коммиту — см. GitHub Actions (docs/readme + скрины; презентация не трогалась).
```
- Известные ручные шаги перед публичным продом (не код): реальные телефон/email в `/admin` (сейчас placeholder), смена `ADMIN_PASSWORD`/`SESSION_SECRET`, VPS в РФ + домен + HTTPS, уведомление РКН, юр. проверка `/offer /privacy /consent /delivery`, ключи ЮKassa при онлайн-оплате, собственные фото вместо стоковых.
