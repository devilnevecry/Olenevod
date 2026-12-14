/**
 * Olenevod brand mark: official deer-head logo (single-color version,
 * apps/web/public/logo-mono.svg). On dark backgrounds pass tone="light"
 * to render the inverted (light) version.
 */
export function Brandmark({ size = 28, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-mono.svg"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      className={tone === "light" ? "[filter:invert(1)]" : undefined}
    />
  );
}

export function ProductArt({ slug, name }: { slug: string; name: string }) {
  const tones = ["#EAE6DD", "#E4DDD2", "#DDD8CB", "#E9E2D6", "#DFD9CB"];
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = tones[h % tones.length];
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" role="img" aria-label={`Иллюстрация: ${name} — фирменный знак Оленевод`}>
      <rect width="400" height="260" fill={bg} />
      <image href="/logo-mono.svg" x="140" y="38" width="120" height="120" opacity="0.92" />
      <ellipse cx="200" cy="222" rx="110" ry="10" fill="#1D1D1F" opacity="0.08" />
    </svg>
  );
}
