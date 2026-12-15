#!/usr/bin/env node
// Telegram bot/channel decoration via Bot API (profile, commands, channel
// description/photo, welcome posts and pin). Token is read from the
// TELEGRAM_BOT_TOKEN environment variable or the repo-root .env file
// (same pattern as scripts/env-loader.mjs) and is never printed or logged.
//
// Usage (default is a read-only dry run — no mutations):
//   node scripts/telegram-design.mjs                      dry run: preflight + plan
//   node scripts/telegram-design.mjs --dry-run            same as above
//   node scripts/telegram-design.mjs --apply              bot profile + channel (if admin)
//   node scripts/telegram-design.mjs --post               --apply plus 4 posts and pin
//
// Photo credits: see docs/telegram/POSTS.md and apps/web/public/demo/ATTRIBUTION.md.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHANNEL = "@olenevod_shop";
const BOT_LINK = "https://t.me/olenevod_shop_bot";
const CHANNEL_LINK = "https://t.me/olenevod_shop";
const SITE_LINK = "https://olenevod.ru";
const VK_LINK = "https://vk.com/public98396481";
const ASSETS = resolve(repoRoot, "docs/telegram/assets");
const AVATAR = resolve(ASSETS, "avatar-1024.png");
const WEB_PUB = resolve(repoRoot, "apps/web/public");

function loadToken() {
  if (process.env.TELEGRAM_BOT_TOKEN) return process.env.TELEGRAM_BOT_TOKEN;
  const envFile = process.env.ENV_FILE ? resolve(process.env.ENV_FILE) : resolve(repoRoot, ".env");
  if (!existsSync(envFile)) return "";
  for (const rawLine of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^(?:export\s+)?TELEGRAM_BOT_TOKEN\s*=\s*(.*)$/.exec(rawLine.trim());
    if (!m) continue;
    let v = m[1].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    return v;
  }
  return "";
}

const token = loadToken();
const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply") || args.has("--post") || args.has("--edit");
const POST = args.has("--post");
const EDIT = args.has("--edit");
// Message ids of the already-sent posts (2026-12-15) for --edit caption updates.
const POST_IDS = { P1: 3, P2: 4, P3: 5, P4: 6 };

const SHORT_DESCRIPTION = "Оленина из Воркуты с доставкой по России в термобоксах. Сайт: olenevod.ru. Каталог, корзина и заказы — в боте.";
const DESCRIPTION = [
  "Оленина из Воркуты с доставкой по всей России в термобоксах.",
  "",
  `Купить в магазине: ${SITE_LINK}`,
  `Купить в боте: ${BOT_LINK}`,
  `Канал: ${CHANNEL_LINK}`,
  `ВКонтакте: ${VK_LINK}`
].join("\n");
const CHAT_DESCRIPTION = `Оленина из Воркуты с доставкой по всей России в термобоксах. Купить в магазине: ${SITE_LINK} · Купить в боте: ${BOT_LINK}`;
// Only commands the bot actually handles for customers (apps/bot/src/index.ts):
// /start and /orders (customers see their orders; staff see new orders).
// /stock, /today, /id are staff/internal and are intentionally not published.
const COMMANDS = [
  { command: "start", description: "Открыть магазин" },
  { command: "orders", description: "Мои заказы" }
];

const BUY_LINKS = [
  `Купить в магазине: <a href="${SITE_LINK}">olenevod.ru</a>`,
  `Купить в боте: <a href="${BOT_LINK}">@olenevod_shop_bot</a>`
];
// Captions use HTML parse_mode. Static text contains no <, > or & characters;
// links are emitted as <a href="...">. All lengths are asserted <= 1024 below.
const POSTS = [
  {
    id: "P1",
    photo: resolve(WEB_PUB, "og.jpg"),
    caption: [
      "<b>Оленина из тундры — к вашей кухне</b>",
      "Заморозка −18 °C · термобоксы по всей России",
      "Белок 20–22 г / 100 г · Жир 5–6 г / 100 г · Доставка 1–7 дней",
      "",
      "От тундры до вашей кухни:",
      "1. Стойбище и отбор",
      "2. Быстрая заморозка −35 °C",
      "3. Термобоксы и хладагенты (не выше −12 °C в пути)",
      "4. Ваша кухня (разморозка 8–12 ч в холодильнике, стейки 2–3 мин с каждой стороны, розовая середина — норма)",
      "",
      ...BUY_LINKS,
      `ВКонтакте: <a href="${VK_LINK}">vk.com/public98396481</a>`
    ].join("\n")
  },
  {
    id: "P2",
    photo: resolve(WEB_PUB, "demo/gift-grill.jpg"),
    caption: [
      "<b>Что такое оленина</b>",
      "Нежирное красное мясо северного оленя: на 100 г — 130–140 ккал, белок 20–22 г, жир 5–6 г.",
      "",
      "Медальон из оленины, 400 г — 1 980 ₽",
      "КБЖУ на 100 г: 135 ккал · белок 22 г · жир 5 г",
      "",
      "В каталоге бота — стейки, фарш, колбасы и деликатесы, КБЖУ указано на каждый товар.",
      ...BUY_LINKS
    ].join("\n")
  },
  {
    id: "P3",
    photo: resolve(WEB_PUB, "demo/fillet-thick.jpg"),
    caption: [
      "<b>От тундры до вашей кухни</b>",
      "Быстрая заморозка −35 °C, в пути — не выше −12 °C, хранение дома −18 °C.",
      "",
      "Термобокс: 350 ₽ + 90 ₽/кг. Бесплатно от 7 000 ₽",
      "Москва — 1–2 дня, Санкт-Петербург — 2–3 дня, по России — 1–7 дней.",
      "",
      "Пришло тёплым? Сфотографируйте и напишите нам в день доставки — заменим или вернём деньги.",
      ...BUY_LINKS
    ].join("\n")
  },
  {
    id: "P4",
    photo: resolve(WEB_PUB, "demo/sausage-smoked.jpg"),
    caption: [
      "<b>Промокоды для первых заказов</b>",
      "FIRST500 −500 ₽ от 5 000 ₽",
      "OLENEVOD10 −10% от 3 000 ₽",
      "",
      "Стейки, фарш и деликатесы — в каталоге бота.",
      ...BUY_LINKS
    ].join("\n")
  }
];

function assertLimits() {
  const checks = [
    ["short_description", SHORT_DESCRIPTION.length, 120],
    ["description", DESCRIPTION.length, 512],
    ["chat_description", CHAT_DESCRIPTION.length, 255],
    ...POSTS.map((p) => [`caption ${p.id}`, p.caption.length, 1024])
  ];
  for (const [name, len, max] of checks) {
    if (len > max) throw new Error(`${name} is ${len} chars, limit is ${max}`);
    console.log(`[plan] ${name}: ${len}/${max} chars`);
  }
}

async function api(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(30000)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const desc = data.description ?? `HTTP ${res.status}`;
    throw new Error(`${method} failed: ${desc}`);
  }
  return data.result;
}

async function apiTry(label, fn) {
  try {
    const result = await fn();
    console.log(`[ok] ${label}`);
    return { ok: true, result };
  } catch (e) {
    console.log(`[fail] ${label}: ${e.message}`);
    return { ok: false, error: e.message };
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  assertLimits();
  if (!token) {
    console.error("[error] TELEGRAM_BOT_TOKEN is empty (not in env or .env) — nothing to do");
    process.exit(1);
  }
  console.log(`[mode] ${POST ? "post (apply + posts + pin)" : EDIT ? "edit (apply + caption updates)" : APPLY ? "apply (profile + channel)" : "dry-run (read-only)"}`);

  // --- Preflight (read-only) ---
  const me = await apiTry("getMe", () => api("getMe"));
  if (!me.ok) process.exit(1);
  console.log(`[preflight] bot @${me.result.username} (id ${me.result.id})`);
  console.log(`[preflight] bot short_description: ${JSON.stringify(me.result.short_description ?? "")}`);
  console.log(`[preflight] bot description: ${JSON.stringify(me.result.description ?? "")}`);

  const chat = await apiTry(`getChat ${CHANNEL}`, () => api("getChat", { chat_id: CHANNEL }));
  let member = null;
  let canPost = false, canPin = false, canChangeInfo = false;
  if (chat.ok) {
    console.log(`[preflight] channel "${chat.result.title}" type=${chat.result.type} id=${chat.result.id}`);
    console.log(`[preflight] channel description: ${JSON.stringify(chat.result.description ?? "")}`);
    const m = await apiTry("getChatMember", () => api("getChatMember", { chat_id: CHANNEL, user_id: me.result.id }));
    if (m.ok) {
      member = m.result;
      console.log(`[preflight] bot membership status: ${member.status}`);
      if (member.status === "administrator") {
        canPost = Boolean(member.can_post_messages);
        canPin = Boolean(member.can_pin_messages);
        canChangeInfo = Boolean(member.can_change_info);
        console.log(`[preflight] rights: can_post_messages=${canPost} can_pin_messages=${canPin} can_change_info=${canChangeInfo} can_delete_messages=${Boolean(member.can_delete_messages)}`);
      } else {
        console.log("[preflight] bot is NOT an administrator in the channel");
      }
    }
  } else {
    console.log("[preflight] channel unreachable — channel steps will be skipped");
  }
  const isAdmin = member?.status === "administrator";

  if (!APPLY) {
    console.log("[dry-run] planned bot profile: setMyShortDescription, setMyDescription, setMyCommands(start, orders), setMyProfilePhoto(avatar-1024.png)");
    console.log(`[dry-run] planned channel (requires admin): setChatDescription, setChatPhoto — admin=${isAdmin}`);
    console.log(`[dry-run] planned posts (requires can_post_messages=${canPost}): ${POSTS.map((p) => p.id).join(", ")} then pin P1 (requires can_pin_messages=${canPin})`);
    console.log("[dry-run] re-run with --apply or --post to apply");
    return;
  }

  // --- Bot profile (always allowed for the bot itself) ---
  await apiTry("setMyShortDescription", () => api("setMyShortDescription", { short_description: SHORT_DESCRIPTION }));
  await apiTry("setMyDescription", () => api("setMyDescription", { description: DESCRIPTION }));
  await apiTry("setMyCommands", () => api("setMyCommands", { commands: COMMANDS }));
  const photoBuf = readFileSync(AVATAR);
  const profForm = new FormData();
  // setMyProfilePhoto expects InputProfilePhoto JSON with an attach:// file
  // reference; sending the raw file as the "photo" field fails with
  // "photo isn't specified" (verified live 2026-12-15).
  profForm.set("photo", JSON.stringify({ type: "static", photo: "attach://avatar-1024.png" }));
  profForm.set("avatar-1024.png", new Blob([photoBuf], { type: "image/png" }), "avatar-1024.png");
  const profPhoto = await apiTry("setMyProfilePhoto", () => api("setMyProfilePhoto", profForm));
  if (!profPhoto.ok) console.log("[note] bot avatar needs manual upload via @BotFather /setuserpic (see docs/telegram/POSTS.md)");

  // --- Channel profile (only with verified admin rights) ---
  let messageIds = {};
  let pinned = false;
  if (!chat.ok || !isAdmin) {
    console.log("[skip] channel profile/posts: bot is not a channel administrator (grant admin, then re-run with --apply/--post)");
  } else {
    if (canChangeInfo) {
      await apiTry("setChatDescription", () => api("setChatDescription", { chat_id: CHANNEL, description: CHAT_DESCRIPTION }));
      const chatForm = new FormData();
      chatForm.set("chat_id", CHANNEL);
      chatForm.set("photo", new Blob([photoBuf], { type: "image/png" }), "avatar-1024.png");
      await apiTry("setChatPhoto", () => api("setChatPhoto", chatForm));
    } else {
      console.log("[skip] setChatDescription/setChatPhoto: can_change_info is false");
    }
    if (EDIT) {
      for (const post of POSTS) {
        const mid = POST_IDS[post.id];
        if (!mid) continue;
        await apiTry(`editMessageCaption ${post.id}`, () => api("editMessageCaption", { chat_id: CHANNEL, message_id: mid, caption: post.caption, parse_mode: "HTML" }));
        await sleep(500);
      }
    }
    if (POST) {
      if (!canPost) {
        console.log("[skip] posts: can_post_messages is false");
      } else {
        let stopped = false;
        for (const post of POSTS) {
          if (stopped) break;
          const form = new FormData();
          form.set("chat_id", CHANNEL);
          form.set("photo", new Blob([readFileSync(post.photo)], { type: post.photo.endsWith(".jpg") ? "image/jpeg" : "image/png" }), post.id + ".jpg");
          form.set("caption", post.caption);
          form.set("parse_mode", "HTML");
          const r = await apiTry(`sendPhoto ${post.id}`, () => api("sendPhoto", form));
          if (r.ok) {
            messageIds[post.id] = r.result.message_id;
            console.log(`[post] ${post.id} message_id=${r.result.message_id}`);
            await sleep(800);
          } else {
            console.log(`[stop] posting stopped after ${post.id} failure — fix the error, then re-run (posts already sent are NOT rolled back)`);
            stopped = true;
          }
        }
        if (!stopped && canPin && messageIds.P1) {
          const pin = await apiTry("pinMessage P1", () => api("pinMessage", { chat_id: CHANNEL, message_id: messageIds.P1, disable_notification: true }));
          pinned = pin.ok;
        } else if (!canPin) {
          console.log("[skip] pinMessage: can_pin_messages is false");
        }
      }
    }
  }

  // --- Verify (read-only) ---
  const me2 = await apiTry("getMe (verify)", () => api("getMe"));
  if (me2.ok) {
    console.log(`[verify] short_description: ${JSON.stringify(me2.result.short_description ?? "")}`);
    console.log(`[verify] description: ${JSON.stringify(me2.result.description ?? "")}`);
  }
  const cmds = await apiTry("getMyCommands (verify)", () => api("getMyCommands"));
  if (cmds.ok) console.log(`[verify] commands: ${JSON.stringify(cmds.result)}`);
  if (chat.ok) {
    const chat2 = await apiTry("getChat (verify)", () => api("getChat", { chat_id: CHANNEL }));
    if (chat2.ok) {
      console.log(`[verify] channel description: ${JSON.stringify(chat2.result.description ?? "")}`);
      console.log(`[verify] channel photo present: ${Boolean(chat2.result.photo)}`);
    }
  }
  console.log(`[summary] posts=${JSON.stringify(messageIds)} pinned=${pinned}`);
}

main().catch((e) => {
  console.error(`[error] ${e.message}`);
  process.exit(1);
});
