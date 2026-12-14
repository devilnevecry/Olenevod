#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
file="${1:?usage: restore.sh <backup.sql|store.json>}"
case "$file" in
  *.json)
    docker compose exec -T web mkdir -p /app/data
    docker compose exec -T web sh -c 'cat > /app/data/store.json' < "$file"
    echo "Restored JSON store from $file (restart web: docker compose restart web)"
    ;;
  *.sql)
    docker compose exec -T db psql -U venison -d venison < "$file"
    echo "Restored Postgres from $file"
    ;;
  *)
    echo "Unknown backup format: $file" >&2
    exit 1
    ;;
esac
