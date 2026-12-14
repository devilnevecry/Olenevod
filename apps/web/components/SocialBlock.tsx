import { ArrowUpRight, Send, MessageCircle, Play, BookOpen, Sparkles, Users } from "lucide-react";
import { getSettings } from "@/lib/store";

/** RU-platform socials only (VK, Telegram, MAX, Dzen, Rutube). No Meta products. Empty URL = hidden. */
export function SocialBlock() {
  const s = getSettings();
  const links = [
    s.socialVk ? { href: s.socialVk, label: "ВКонтакте", note: "сообщество ПСК «Оленевод»", icon: <Users size={18} strokeWidth={1.5} aria-hidden /> } : null,
    s.socialTelegramChannel ? { href: s.socialTelegramChannel, label: "Telegram-канал", note: "поставки, рецепты, свежий забой", icon: <Send size={18} strokeWidth={1.5} aria-hidden /> } : null,
    s.socialTelegramBot ? { href: s.socialTelegramBot, label: "Telegram-бот магазина", note: "заказ в 2 клика", icon: <MessageCircle size={18} strokeWidth={1.5} aria-hidden /> } : null,
    s.socialMax ? { href: s.socialMax, label: "MAX", note: "мы в MAX", icon: <Sparkles size={18} strokeWidth={1.5} aria-hidden /> } : null,
    s.socialDzen ? { href: s.socialDzen, label: "Дзен", note: "статьи и рецепты", icon: <BookOpen size={18} strokeWidth={1.5} aria-hidden /> } : null,
    s.socialRutube ? { href: s.socialRutube, label: "Rutube", note: "видео и производство", icon: <Play size={18} strokeWidth={1.5} aria-hidden /> } : null
  ].filter(Boolean) as Array<{ href: string; label: string; note: string; icon: React.ReactNode }>;

  if (links.length === 0) return null;

  return (
    <div>
      <h2 className="text-2xl font-bold md:text-3xl">Мы на связи и в соцсетях</h2>
      <p className="prose-measure mt-3 text-ink2">Новости поставок, рецепты из оленины и свежий забой — в российских соцсетях и мессенджерах.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noreferrer" className="card flex min-h-[64px] items-center justify-between gap-3 px-5 py-3 transition-colors hover:border-ink">
              <span className="flex items-center gap-3">
                <span className="text-accent">{l.icon}</span>
                <span>
                  <span className="block font-semibold">{l.label}</span>
                  <span className="block text-sm text-ink2">{l.note}</span>
                </span>
              </span>
              <ArrowUpRight size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink2" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
