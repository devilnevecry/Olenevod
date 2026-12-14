# AGENTS.md — Venison Store (Website + Telegram Bot)

You are a senior full-stack engineer executing the ENTIRE project end-to-end in a single run.
Do NOT stop after a partial milestone and ask "should I continue?". Keep executing stages A through E until all quality gates pass and documentation is written.

## 0. Execution & Anti-Shortcut Rules (Critical for fast models)
- **No questions, no pauses:** Never ask the user for clarification. Make sensible engineering decisions, log them in `docs/DECISIONS.md`, and keep moving.
- **No stubs or fake passes:** Never write `TODO`, `FIXME`, placeholder logic, mocked test assertions that bypass real DB/logic, or claim a command passed without actually running it and recording real output in `docs/PROGRESS.md`.
- **Loop guard:** If the same test, build, or lint error fails 3 times in a row with the same root cause, stop patching blindly—inspect the actual error log/stack trace, simplify or isolate the failing unit, and re-verify.
- **Zero-key demo mode first:** Every external service (YooKassa, CDEK, DaData, SMTP, Telegram Bot API) must work out of the box in local/demo mode with zero API keys required. Real providers activate via `.env` with graceful fallback when keys are missing or upstream fails.
- **Pin & verify dependencies:** Before adding a package, check `npm view <pkg> version time` (or lockfile/registry), pin exact versions, commit the lockfile, and avoid packages published less than 14 days ago.
- **Language rule:** All user-facing UI, bot messages, and owner docs (`README.md`, `docs/ADMIN_GUIDE.md`, `docs/BOT.md`, `docs/DEPLOY.md`, `docs/CUSTOMIZATION.md`) are in **Russian**. Code, comments, types, and git commits (Conventional Commits) are in **English**.

## 1. Product & Domain
- Online store selling venison (reindeer/deer meat) across Russia with frozen/chilled cold-chain delivery.
- Categories: steaks and fillets; ground meat and stew cuts; sausages and delicacies (jerky, smoked); offal and bones; gift sets.
- Shared monorepo (`packages/core` + `packages/db`) used by both Web (`apps/web`) and Telegram Bot (`apps/bot`) plus background worker (`apps/worker`).
- Brand ("Оленевод"), legal entity (ИНН, ОГРН, реквизиты), contacts, delivery zones, promo codes, content, and legal page templates live in DB `Settings` and are editable in `/admin` (never hardcoded).

## 2. Fixed Stack & Architecture
- **Monorepo (npm workspaces):**
  - `apps/web`: Next.js (App Router, TypeScript strict), Tailwind CSS, `motion`, `zod`, `react-hook-form`, `lucide-react`, `sharp`.
  - `apps/bot`: `grammY` bot (polling in dev, webhook with secret token in prod; throttled, idempotent callbacks, graceful shutdown, never crashes on stale buttons).
  - `apps/worker`: `node-cron` jobs (expire unpaid stock reservations, deduplicated low-stock alerts to admin Telegram chat, back-in-stock notifications).
  - `packages/db`: Prisma + PostgreSQL (with SQLite/test fallback only if configured for unit isolation, while integration & Docker run against Postgres).
  - `packages/core`: Single source of truth for catalog, pricing, promos, cart, stock, order state machine, delivery providers (`zones`, `pickup`, `cdek` interface/adapter), payment providers (`demo`, `cod`, `invoice`, `yookassa` interface/adapter), notifications, and settings.
- **Auth & Security:** Custom admin auth (`argon2` password hashing, `httpOnly` `SameSite` session cookie, `OWNER` and `MANAGER` roles, login rate limiting, CSRF protection). Seed initial `OWNER` from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; show a prominent warning in `/admin` when using default credentials.
- **Assets & Fonts:** Self-hosted `@fontsource-variable/inter` (Cyrillic). No external CDNs, no Google Fonts, no third-party trackers by default (Yandex.Metrika optional in Settings only after cookie consent). Uploaded images stored in a persistent volume, converted to WebP/AVIF via `sharp`, served with cache headers.

## 3. Required Features Across All Layers
- **Storefront (`apps/web`):** Home (hero, pinned scroll-storytelling section "От тундры до вашей кухни" with 4 steps, categories, popular products, cold-chain explanation, КБЖУ & quality, FAQ, reviews), Catalog (category/availability/price filters, search, sort, pagination), Product (gallery, pack-size variants, КБЖУ per 100 g, composition, shelf life, storage temp, origin, stepper, add-to-cart, out-of-stock waitlist/pre-order, related items), Cart (drawer + `/cart`, promo codes, delivery zone & ETA calculator), Checkout (`+7` phone validation, structured address + optional DaData, promo & free-shipping rules, consents, order comment), Order tracking page by secret token, Customer Account (one-time code confirmed via Telegram bot + dev simulation endpoint for testing, order history, saved addresses, reorder), Info/Legal pages (templates marked for lawyer review), `404`/`500`, cookie banner, `sitemap.xml`, `robots.txt`, OpenGraph, JSON-LD.
- **Stock & Orders (`packages/core`):** Variant has `onHand` and `reserved` (`available = onHand - reserved`). Reserve on order creation with configurable TTL (default 30 min); worker releases expired reservations; commit on payment or COD confirmation. Atomic conditional DB updates inside transactions (never read-then-write). Must pass a concurrency test: 50 parallel checkouts for 10 units -> strictly 10 successes, zero negative stock. Full append-only `StockMovement` log (`RECEIPT`, `SALE`, `RESERVE`, `RELEASE`, `WRITE_OFF`, `ADJUSTMENT`, `RETURN`) with batch/expiry support and `OrderEvent` audit log.
- **Admin (`/admin`):** Fast inline/quick stock controls (`+1/-1`, receipt, write-off, inventory count, CSV import/export, history), orders with status transitions (`NEW`, `AWAITING_PAYMENT`, `PAID`, `PACKING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`), tracking number, packing-slip print view, catalog/media/КБЖУ editor, promo codes, delivery/payment settings, CMS/legal pages, store settings, staff roles, audit log, Telegram test alert.
- **Telegram Bot (`apps/bot`):** Full shopping flow (`/start`, catalog, variants, cart, checkout, payment link/demo pay, orders, reorder, support relay, back-in-stock alerts, site login deep link `login_<token>`) + staff mode (`/orders`, `/stock`, `/today`, inline order status buttons, low-stock & new-order alerts).

## 4. Design System (Calm Northern Premium — Strict)
- Palette: `bg #FBFBF9`, `bg-alt #F2F1EC`, `ink #1D1D1F`, `ink-2 #6E6E73`, `line #D2D2D7`, `dark #0B0B0C`, accent `#9B2D3A` (hover `#7F2430`), success `#2F7D57`. Subtle photo scrims only—no neon gradients, no purple/blue, no glassmorphism cards, no glowing blobs, no cliché "why choose us" icon grids or stock filler phrases.
- Typography & Layout: `Inter Variable`, tabular numerals for prices, `<= 70ch` prose measure, `1200px` max container, `120–160px` desktop section rhythm, `52px` sticky header with cart counter, `20–28px` card radius, pill buttons, `>= 44px` mobile touch targets (tested at `320`, `375`, `768`, `1280`, `1920px`).
- Icons & Motion: `lucide-react` (`1.5` stroke) only; **zero emojis in UI**. Animate only `transform` and `opacity` (60 fps) with `prefers-reduced-motion` support.
- Media: Original minimal SVG brand mark (antler + wordmark), favicons, OG generator. Free-license demo photos (`Unsplash`/`Pexels`) downloaded into `apps/web/public/demo` with `ATTRIBUTION.md` if network works, or clean SVG/CSS placeholders + `docs/PHOTOS_TODO.md` if offline. Never use copyrighted logos or AI-slop art.

## 5. Quality Gates & Delivery
Before finishing, run and verify:
1. `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run e2e` (Playwright).
2. Clean-clone verification in a temp folder: `cp .env.example .env`, `docker compose up -d --build`, seed, healthcheck on web/bot/worker, and a complete end-to-end demo order.
3. Security & accessibility check: `zod` validation on inputs, rate limits on auth/checkout/webhooks, CSP/security headers, parameterized queries, no secrets in git, no serious/critical `axe` issues.
4. Deliverables: `README.md` (with SVG banner, Mermaid diagram, quick start, screenshots from `npm run screenshots` in `docs/screenshots`), `docs/ARCHITECTURE.md`, `docs/DEPLOY.md`, `docs/ADMIN_GUIDE.md`, `docs/BOT.md`, `docs/CUSTOMIZATION.md` (owner replacement checklist), `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docker-compose.yml`, `docker-compose.dev.yml`, `.env.example`, `scripts/deploy.sh`, `scripts/backup.sh`, `scripts/restore.sh`, `scripts/seed.sh`, `Makefile`, CI workflow, and `LICENSE` (all rights reserved). If `gh auth status` succeeds and `<REPO_NAME>` is provided, initialize git (`main`), commit logically, create private repo, and push; if not authenticated, write exact commands to `docs/PUBLISH.md`.