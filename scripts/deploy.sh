#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cp -n .env.example .env || true
docker compose up -d --build
echo "Waiting for web health..."
for i in $(seq 1 30); do
  if curl -fs http://localhost:3000/api/health >/dev/null 2>&1; then echo "web OK"; break; fi
  sleep 2
done
curl -fs http://localhost:3000/api/health
echo "Deploy complete."
