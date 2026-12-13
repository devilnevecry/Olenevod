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
