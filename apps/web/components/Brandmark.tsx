export function Brandmark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
      <path d="M12 34c0-9 1-16 5-22M12 20c-3-1-5-3-6-6M17 12c-2-3-2-6-1-9M28 34c0-9-1-16-5-22M28 20c3-1 5-3 6-6M23 12c2-3 2-6 1-9M20 34V10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ProductArt({ slug, name }: { slug: string; name: string }) {
  const tones = ["#EAE6DD", "#E4DDD2", "#DDD8CB", "#E9E2D6", "#DFD9CE"];
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = tones[h % tones.length];
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" role="img" aria-label={`Иллюстрация: ${name}`}>
      <rect width="400" height="260" fill={bg} />
      <g stroke="#9B2D3A" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M160 210c0-70 8-120 36-168" />
        <path d="M160 150c-24-10-40-26-48-50" />
        <path d="M196 42c-14-24-16-48-8-72" />
        <path d="M240 210c0-70-8-120-36-168" />
        <path d="M240 150c24-10 40-26 48-50" />
        <path d="M204 42c14-24 16-48 8-72" />
        <path d="M200 210V30" />
      </g>
      <ellipse cx="200" cy="222" rx="110" ry="10" fill="#1D1D1F" opacity="0.08" />
    </svg>
  );
}
