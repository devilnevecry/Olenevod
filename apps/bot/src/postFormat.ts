/**
 * Telegram message entities -> HTML (parse_mode=HTML).
 *
 * Entity offset/length are in UTF-16 code units. JavaScript string indexes
 * are also UTF-16 code units, so segment slicing by offset matches Telegram.
 * Overlapping/nested entities are handled by splitting the text at every
 * entity boundary and wrapping each segment with its active entities.
 */

export interface TgEntityLike {
  type: string;
  offset: number;
  length: number;
  url?: string;
  language?: string;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, "&quot;");
}

/** Outer-to-inner wrapper order for a segment with several active entities. */
const WRAP_ORDER = ["blockquote", "pre", "code", "bold", "italic", "underline", "strikethrough", "spoiler", "text_link"] as const;

function openTag(entity: TgEntityLike): string {
  switch (entity.type) {
    case "bold": return "<b>";
    case "italic": return "<i>";
    case "underline": return "<u>";
    case "strikethrough": return "<s>";
    case "spoiler": return "<tg-spoiler>";
    case "code": return "<code>";
    case "pre": {
      const lang = entity.language && /^[a-z0-9_-]+$/i.test(entity.language) ? ` language="${escapeAttr(entity.language)}"` : "";
      return `<pre${lang}>`;
    }
    case "blockquote":
    case "expandable_blockquote": return "<blockquote>";
    case "text_link": return `<a href="${escapeAttr(entity.url ?? "")}">`;
    default: return ""; // mention, hashtag, url, email, phone_number, cashtag, custom_emoji…
  }
}

function closeTag(entity: TgEntityLike): string {
  switch (entity.type) {
    case "bold": return "</b>";
    case "italic": return "</i>";
    case "underline": return "</u>";
    case "strikethrough": return "</s>";
    case "spoiler": return "</tg-spoiler>";
    case "code": return "</code>";
    case "pre": return "</pre>";
    case "blockquote":
    case "expandable_blockquote": return "</blockquote>";
    case "text_link": return "</a>";
    default: return "";
  }
}

function wrapKey(entity: TgEntityLike): string {
  // expandable_blockquote renders as a plain blockquote like blockquote does.
  return entity.type === "expandable_blockquote" ? "blockquote" : entity.type;
}

export function entitiesToHtml(text: string, entities?: TgEntityLike[] | null): string {
  if (!text) return "";
  const list = (entities ?? []).filter(
    (e) => Number.isFinite(e.offset) && Number.isFinite(e.length) && e.length > 0 && e.offset >= 0 && e.offset < text.length
  );
  if (list.length === 0) return escapeHtml(text);

  const points = new Set<number>([0, text.length]);
  for (const e of list) {
    points.add(Math.max(0, Math.min(text.length, e.offset)));
    points.add(Math.max(0, Math.min(text.length, e.offset + e.length)));
  }
  const sorted = [...points].sort((a, b) => a - b);

  let out = "";
  for (let i = 0; i + 1 < sorted.length; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (b <= a) continue;
    const active = list
      .filter((e) => e.offset <= a && a < e.offset + e.length)
      .sort((x, y) => WRAP_ORDER.indexOf(wrapKey(x) as typeof WRAP_ORDER[number]) - WRAP_ORDER.indexOf(wrapKey(y) as typeof WRAP_ORDER[number]));
    let html = escapeHtml(text.slice(a, b));
    // Wrap innermost first so WRAP_ORDER ends up outermost -> innermost.
    for (let j = active.length - 1; j >= 0; j--) {
      const open = openTag(active[j]);
      if (!open) continue;
      html = `${open}${html}${closeTag(active[j])}`;
    }
    out += html;
  }
  return out;
}
