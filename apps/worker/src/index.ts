import cron from "node-cron";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Store, Notifier } from "@venison/core";
import { createWorkerJobs } from "./jobs.js";

const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID ?? "";
const threshold = Number(process.env.LOW_STOCK_THRESHOLD ?? 3);
const store = new Store(undefined, undefined, { persistFile: process.env.DATA_FILE || undefined });
const notifier = new Notifier(process.env as Record<string, string | undefined>);
const jobs = createWorkerJobs(store, (chat, text) => notifier.sendTelegram(chat, text), adminChatId, threshold);

console.log("[worker] demo store: worker has its OWN in-memory Store — no shared data with web/bot yet; jobs act only on worker-local data until Postgres (packages/db) is wired. See docs/DEPLOY.md.");
const heartbeatFile = process.env.WORKER_HEARTBEAT_FILE || (process.env.DATA_FILE ? `${dirname(process.env.DATA_FILE)}/worker-heartbeat` : undefined);
function heartbeat(): void {
  if (!heartbeatFile) return;
  try {
    mkdirSync(dirname(heartbeatFile), { recursive: true });
    writeFileSync(heartbeatFile, new Date().toISOString());
  } catch { /* healthcheck will surface persistent failures */ }
}
heartbeat();
console.log("[worker] jobs scheduled: expire every minute, low-stock every 15 min, back-in-stock every 5 min");

const tasks = [
  cron.schedule("* * * * *", () => {
    heartbeat();
    const expired = jobs.runExpire();
    if (expired.length) console.log(`[worker] expired reservations: ${expired.join(", ")}`);
  }),
  cron.schedule("*/15 * * * *", () => {
    const { alerted } = jobs.runLowStock();
    if (alerted.length) console.log(`[worker] low stock alerts: ${alerted.join(", ")}`);
  }),
  cron.schedule("*/5 * * * *", () => {
    const sent = jobs.runBackInStock();
    if (sent) console.log(`[worker] back-in-stock notifications queued: ${sent}`);
  })
];

const shutdown = () => {
  console.log("[worker] shutting down");
  for (const t of tasks) t.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
