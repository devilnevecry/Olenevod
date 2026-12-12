#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp=$(date +%Y%m%d-%H%M%S)
docker compose exec -T db pg_dump -U venison -d venison > "backups/venison-$stamp.sql"
echo "Backup written: backups/venison-$stamp.sql"
