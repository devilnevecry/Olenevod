#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cp -n .env.example .env || true
npm install
npm run build -w @venison/core
npx prisma migrate deploy --schema packages/db/prisma/schema.prisma || npx prisma db push --schema packages/db/prisma/schema.prisma
npm run seed
