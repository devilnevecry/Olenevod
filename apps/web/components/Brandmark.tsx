/**
 * Olenevod brand mark: hand-drawn symmetric reindeer antlers with a red
 * forehead diamond. Original vector artwork created for this project
 * (no third-party assets, no AI-generated imagery) - all rights reserved
 * by ПСК «Оленевод» (see LICENSE).
 */
const LEFT_PATHS = [
  "M30 52C23 47 17 39 15 28C14 21 16 13 21 7",
  "M16.5 33C12.5 30 10.5 25.5 10.5 20",
  "M22 42C18 38 16 33.5 16.5 28.5",
  "M27 48C24 44 23 39.5 24 34.5"
];

export function Brandmark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {LEFT_PATHS.map((d) => <path key={d} d={d} />)}
        <g transform="translate(64 0) scale(-1 1)">
          {LEFT_PATHS.map((d) => <path key={d} d={d} />)}
        </g>
        <path d="M24 56C28 52 36 52 40 56" />
      </g>
      <path d="M32 39.5L35.2 44L32 48.5L28.8 44Z" fill="#9B2D3A" />
    </svg>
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
      <g transform="translate(136 26) scale(2)">
        <g stroke="#9B2D3A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.9">
          {LEFT_PATHS.map((d) => <path key={d} d={d} />)}
          <g transform="translate(64 0) scale(-1 1)">
            {LEFT_PATHS.map((d) => <path key={d} d={d} />)}
          </g>
          <path d="M24 56C28 52 36 52 40 56" />
        </g>
        <path d="M32 39.5L35.2 44L32 48.5L28.8 44Z" fill="#9B2D3A" />
      </g>
      <ellipse cx="200" cy="222" rx="110" ry="10" fill="#1D1D1F" opacity="0.08" />
    </svg>
  );
}
