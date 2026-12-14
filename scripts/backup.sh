#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp=$(date +%Y%m%d-%H%M%S)
docker compose exec -T db pg_dump -U venison -d venison > "backups/venison-$stamp.sql" || true
# Pilot JSON store snapshot (web-data volume) — orders/stock/settings state.
docker compose exec -T web sh -c 'cat /app/data/store.json' > "backups/store-$stamp.json" 2>/dev/null || true
docker compose exec -T web sh -c 'cat /app/data/state.json' > "backups/state-$stamp.json" 2>/dev/null || true
echo "Backup written: backups/venison-$stamp.sql, backups/store-$stamp.json, backups/state-$stamp.json"
