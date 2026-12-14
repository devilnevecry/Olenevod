// Bot healthcheck: Telegram getMe with the configured token.
const token = process.env.TELEGRAM_BOT_TOKEN ?? "";
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is empty (bot runs in demo mode and exits)");
  process.exit(1);
}
try {
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(10000) });
  process.exit(res.ok ? 0 : 1);
} catch {
  process.exit(1);
}
