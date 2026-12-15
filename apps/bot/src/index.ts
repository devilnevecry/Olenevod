import { Bot, InputFile, webhookCallback } from "grammy";
import { createServer } from "node:http";
import { PROMO_CODES, Store, Notifier } from "@venison/core";
import { BotHandlers, type BotContextLike } from "./handlers.js";
import type { TgEntityLike } from "./postFormat.js";

const token = process.env.TELEGRAM_BOT_TOKEN ?? "";
const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID ?? "";
const adminIds = (process.env.BOT_ADMIN_IDS ?? "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0);
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const webhookSecret = process.env.BOT_WEBHOOK_SECRET ?? "";
const channelId = process.env.TELEGRAM_CHANNEL ?? "@olenevod_shop";
const useWebhook = process.env.BOT_MODE === "webhook" && Boolean(webhookSecret);

// Shared pilot store: with DATA_FILE set, web/bot/worker on one host share
// one JSON snapshot (refresh-if-newer in @venison/core Store). Postgres via
// packages/db remains the scale-out path when moving beyond one host.
const store = new Store(undefined, undefined, { persistFile: process.env.DATA_FILE || undefined });
const notifier = new Notifier(process.env as Record<string, string | undefined>);

const reservationTtl = Number(process.env.RESERVATION_TTL_MINUTES ?? 30);
const paymentMode: "demo" | "yookassa" =
  process.env.PAYMENT_MODE === "yookassa" || (process.env.YOOKASSA_SHOP_ID && process.env.YOOKASSA_SECRET_KEY)
    ? "yookassa"
    : "demo";
const handlers = new BotHandlers(store, {
  adminIds,
  siteUrl,
  paymentMode,
  yookassaEnv: process.env as Record<string, string | undefined>,
  shippingBoxRub: Number(process.env.SHIPPING_BOX_RUB ?? 350) || 350,
  shippingPerKgRub: Number(process.env.SHIPPING_PER_KG_RUB ?? 90) || 90,
  reservationTtlMinutes: Number.isFinite(reservationTtl) && reservationTtl > 0 ? reservationTtl : 30,
  promos: PROMO_CODES,
  notifyAdmin: adminChatId ? (text) => notifier.sendTelegram(adminChatId, text).then(() => undefined) : undefined
});

type GrammyCtx = {
  from?: { id: number };
  message?: {
    text?: string;
    caption?: string;
    entities?: TgEntityLike[];
    caption_entities?: TgEntityLike[];
    photo?: Array<{ file_id: string }>;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reply: (...args: any[]) => Promise<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  editMessageText: (...args: any[]) => Promise<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answerCallbackQuery: (...args: any[]) => Promise<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  replyWithPhoto: (...args: any[]) => Promise<any>;
  api: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sendPhoto: (chatId: string, photo: string, other?: any) => Promise<{ message_id: number }>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sendMessage: (chatId: string, text: string, other?: any) => Promise<{ message_id: number }>;
  };
};

function toCtx(ctx: GrammyCtx): BotContextLike {
  return {
    fromId: ctx.from?.id ?? 0,
    reply: async (text, buttons) => {
      await ctx.reply(text, buttons ? { reply_markup: { inline_keyboard: buttons } } : undefined);
    },
    edit: async (text, buttons) => {
      await ctx.editMessageText(text, buttons ? { reply_markup: { inline_keyboard: buttons } } : undefined);
    },
    answerCallback: async (text) => { await ctx.answerCallbackQuery(text); },
    sendPhoto: async (photo, caption, buttons) => {
      // grammY requires InputFile for binary uploads — a raw Buffer is rejected.
      await ctx.replyWithPhoto(new InputFile(Buffer.from(photo)), {
        caption,
        reply_markup: buttons ? { inline_keyboard: buttons } : undefined
      });
    },
    requestContact: async (prompt) => {
      await ctx.reply(prompt, {
        reply_markup: {
          keyboard: [[{ text: "Отправить мой номер телефона", request_contact: true }]],
          one_time_keyboard: true,
          resize_keyboard: true
        }
      });
    },
    textEntities: ctx.message?.caption_entities ?? ctx.message?.entities,
    messageText: ctx.message?.caption ?? ctx.message?.text ?? "",
    photoFileId: ctx.message?.photo?.at(-1)?.file_id,
    replyFormatted: async (html, buttons) => {
      await ctx.reply(html, {
        parse_mode: "HTML",
        reply_markup: buttons ? { inline_keyboard: buttons } : undefined
      });
    },
    sendPhotoById: async (fileId, captionHtml, buttons) => {
      await ctx.replyWithPhoto(fileId, {
        caption: captionHtml,
        parse_mode: "HTML",
        reply_markup: buttons ? { inline_keyboard: buttons } : undefined
      });
    },
    publishPost: async (post) => {
      const other = {
        parse_mode: "HTML" as const,
        reply_markup: post.buttons ? { inline_keyboard: post.buttons } : undefined
      };
      if (post.photoFileId) {
        const r = await ctx.api.sendPhoto(channelId, post.photoFileId, other);
        return r.message_id;
      }
      const r = await ctx.api.sendMessage(channelId, post.textHtml, other);
      return r.message_id;
    }
  };
}

async function main() {
  if (!token) {
    console.warn("[bot] TELEGRAM_BOT_TOKEN is empty — demo mode: bot logic loaded, polling skipped. Set a token to go live.");
    console.warn("[bot] Handlers are covered by tests with a fake Bot API transport (apps/bot/tests).");
    return;
  }

  const bot = new Bot(token);

  // Throttle: at most 5 updates/sec/user (simple in-memory guard).
  const lastSeen = new Map<number, number>();
  bot.use(async (ctx, next) => {
    const id = ctx.from?.id ?? 0;
    const now = Date.now();
    const last = lastSeen.get(id) ?? 0;
    if (now - last < 200) return;
    lastSeen.set(id, now);
    await next();
  });

  bot.command("start", async (ctx) => {
    const payload = (ctx.match ?? "").trim();
    await handlers.handleStart(toCtx(ctx as GrammyCtx), payload || undefined);
  });
  bot.command("orders", async (ctx) => {
    if (handlers.isStaff(toCtx(ctx as GrammyCtx))) await handlers.staffNewOrders(toCtx(ctx as GrammyCtx));
    else await handlers.showMyOrders(toCtx(ctx as GrammyCtx));
  });
  bot.command("stock", async (ctx) => handlers.staffStock(toCtx(ctx as GrammyCtx)));
  bot.command("today", async (ctx) => handlers.staffToday(toCtx(ctx as GrammyCtx)));
  // Helps the owner fill TELEGRAM_ADMIN_CHAT_ID / BOT_ADMIN_IDS from the bot itself.
  bot.command("id", async (ctx) => {
    const id = ctx.from?.id ?? 0;
    console.log(`[bot] /id from chat ${ctx.chat?.id ?? id}`);
    await ctx.reply(`Ваш Telegram ID: ${ctx.chat?.id ?? id}\nУкажите его в TELEGRAM_ADMIN_CHAT_ID и BOT_ADMIN_IDS.`);
  });
  // Channel post composer (admins from BOT_ADMIN_IDS only).
  bot.command("post", async (ctx) => handlers.startPost(toCtx(ctx as GrammyCtx)));
  bot.command("cancel", async (ctx) => handlers.cancelPost(toCtx(ctx as GrammyCtx)));
  bot.on("message:photo", async (ctx) => {
    await handlers.handlePhoto(toCtx(ctx as GrammyCtx));
  });
  bot.on("callback_query:data", async (ctx) => {
    await handlers.handleCallback(toCtx(ctx as GrammyCtx), ctx.callbackQuery.data);
  });
  bot.on("message:contact", async (ctx) => {
    await handlers.handleContact(toCtx(ctx as GrammyCtx), ctx.message.contact.phone_number);
  });
  bot.on("message:text", async (ctx) => {
    await handlers.handleText(toCtx(ctx as GrammyCtx), ctx.message.text);
  });
  bot.catch((err) => console.error("[bot] error:", err.error));

  if (useWebhook) {
    const port = Number(process.env.BOT_WEBHOOK_PORT ?? 8443);
    const handle = webhookCallback(bot, "http", { secretToken: webhookSecret });
    const server = createServer((req, res) => {
      if (req.url === "/health") { res.writeHead(200).end("ok"); return; }
      void handle(req, res);
    });
    server.listen(port, () => console.log(`[bot] webhook listening on :${port}`));
  } else {
    console.log("[bot] polling mode");
    await bot.start();
  }

  const shutdown = async () => {
    console.log("[bot] shutting down");
    try { await bot.stop(); } catch { /* ignore */ }
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

main().catch((e) => { console.error(e); process.exit(1); });
