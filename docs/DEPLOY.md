# Развёртывание

## Локально без Docker (демо)

```bash
cp .env.example .env
npm install
npm run build -w @venison/core
npm run dev            # http://localhost:3000
npm run dev:bot        # опционально; без токена — демо-режим
npm run dev:worker     # опционально
```

## Docker Compose (рекомендуется)

```bash
cp .env.example .env   # задайте свои ADMIN_PASSWORD и SESSION_SECRET
docker compose up -d --build
docker compose ps      # web и db — healthy
curl http://localhost:3000/api/health
```

Сервисы: `db` (Postgres 16, volume `db-data`), `web` (:3000),
`bot`, `worker`. Бот без `TELEGRAM_BOT_TOKEN` завершается с кодом 0 и
сообщением о демо-режиме — это ожидаемо. После веба примените миграции и сид:

```bash
npm run seed           # или scripts/seed.sh на чистом окружении
```

## Скрипты

| Скрипт | Назначение |
|---|---|
| `scripts/deploy.sh` | `docker compose up -d --build` + ожидание health |
| `scripts/backup.sh` | дамп Postgres в `backups/venison-<дата>.sql` |
| `scripts/restore.sh <файл>` | восстановление дампа |
| `scripts/seed.sh` | установка, миграции/push, сид |
| `Makefile` | те же цели через `make` |

## Продакшен-заметки

- Переменные окружения — только через `.env` (см. `.env.example`): ключи
  ЮKassa/СДЭК/DaData/Telegram включают реальные провайдеры, пустые значения —
  демо/zones fallback.
- Бот в проде: `BOT_MODE=webhook`, `BOT_WEBHOOK_SECRET` задан, HTTPS-терминация
  перед портом `BOT_WEBHOOK_PORT` (8443).
- `DEV_CONFIRM_ENABLED=false` в проде (в `docker-compose.yml` уже так):
  вход на сайт подтверждается только через бота.
- Загруженные фото лежат в `apps/web/public/uploads`: в compose для них
  заведён volume `web-uploads` (не теряются при пересоздании контейнера).
- Воркер в демо-режиме работает на собственном in-memory сторе и НЕ видит
  заказы/остатки сайта и бота — джобы осмысленны только после подключения
  общего Postgres (`packages/db`) для web/bot/worker. Стартовый лог воркера
  об этом прямо предупреждает.
- CI: `.github/workflows/ci.yml` — lint, typecheck, тесты, сборка,
  `prisma validate`.

## Прод-чеклист запуска (ПСК «Оленевод»)

1. **Локализация в РФ (152-ФЗ)**: VPS/хостинг физически в России, базы данных — только на территории РФ, трансграничная передача ПДн отключена (внешних CDN/шрифтов нет: шрифт self-hosted, аналитика — только после cookie-согласия).
2. **РКН**: подать уведомление оператора персональных данных на [pd.rkn.gov.ru](https://pd.rkn.gov.ru/operators-registry/notification/form/) до публичного запуска; страницы `/privacy` и `/consent` опубликованы и берут реквизиты из настроек. Внутренняя карта данных (что собираем, кому передаём, сроки) — [PERSONAL_DATA.md](PERSONAL_DATA.md).
3. **Оплата**: `PAYMENT_MODE=demo` для теста без ключей; для боя `PAYMENT_MODE=yookassa` + ключи ЮKassa в `.env` (или `/admin` → «Оплата»). СБП, карты РФ, SberPay и T-Pay — методы одного ЮKassa-интегратора, включаются в кабинете ЮKassa.
4. **Бот**: `TELEGRAM_BOT_TOKEN` задан; админ нажимает Start в боте; `TELEGRAM_ADMIN_CHAT_ID` и `BOT_ADMIN_IDS` заполнены (узнать ID — командой `/id` в боте).
5. **База**: `docker compose up -d db` (volume `db-data`), `prisma db push` (или `migrate deploy` после создания миграций), `npm run seed`. Внимание: если на хосте порт 5432 занят нативным PostgreSQL, для проверки используйте отдельный порт/контейнер. Для локального пилота без БД web персистит заказы/остатки в `DATA_FILE` (в compose — `/app/data/store.json` + volume `web-data`): переживает рестарт одного процесса web, но бот/воркер живут на своих сторах — до подключения общего Postgres это ограничение пилота.
6. **Настройки в `/admin`**: реквизиты ПСК, точки выдачи по городам, тарифы термобокса/кг, порог бесплатной доставки, оптовые скидки HoReCa, соцсети (пустые слоты MAX/Дзен/Rutube скрыты автоматически).

## Запуск в прод одним движением (пилот, Воркута)

Уже настроено в compose: пилотный режим включён (`LOCAL_PILOT=true`), общий `DATA_FILE` у web/bot/worker на volume `web-data` (заказы и остатки переживают рестарты и видны боту/воркеру), в чекауте на пилоте только «оплата при получении» и счёт, демо-оплата серверно заблокирована, healthcheck'и у всех сервисов, рестарты `unless-stopped`.

```bash
cp .env.example .env
# впишите: ADMIN_PASSWORD, SESSION_SECRET, TELEGRAM_BOT_TOKEN,
# TELEGRAM_ADMIN_CHAT_ID, BOT_ADMIN_IDS (свой ID из команды /id в боте)
make prod                 # = scripts/deploy.sh: compose up --build + ожидание health
curl http://localhost:3000/api/health
```

Проверка перед первыми клиентами: открыть сайт → положить товар → оформить самовывозом в Воркуте → заказ появился в `/admin` и алерт в Telegram; бот: каталог → фото товара → заказ (виден в той же админке после обновления файла стора). Бэкап по крону: `0 3 * * * cd /opt/olenevod && bash scripts/backup.sh >> backups/backup.log 2>&1` (дамп Postgres + JSON-снапшот стора).

Остаётся ручным только то, что кодом не делается: домен + HTTPS на VPS в РФ, уведомление в РКН (pd.rkn.gov.ru), ключи ЮKassa — когда будет готова онлайн-оплата (до этого пилот работает на оплате при получении и счетах HoReCa), реальные телефон/email в настройках.
