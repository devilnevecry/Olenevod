#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
file="${1:?usage: restore.sh <backup.sql>}"
docker compose exec -T db psql -U venison -d venison < "$file"
echo "Restored from $file"
