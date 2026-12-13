export type PhotoKind = "raw" | "serving" | "ready";

export interface ProductPhoto { src: string; kind: PhotoKind; alt: string; }

const KIND_LABEL: Record<PhotoKind, string> = {
  raw: "сырая разделка",
  serving: "готовое блюдо, сервировка",
  ready: "готовый продукт, нарезка"
};

const ENTRIES: Array<[string, PhotoKind]> = [
  ["steak-medalion", "serving"],
  ["fillet-thick", "raw"],
  ["rump-steak", "raw"],
  ["ground-venison", "raw"],
  ["stew-cuts", "raw"],
  ["shoulder-roast", "raw"],
  ["sausage-smoked", "ready"],
  ["jerky", "ready"],
  ["prosciutto", "ready"],
  ["tongue", "ready"],
  ["liver", "raw"],
  ["gift-family", "ready"],
  ["gift-grill", "serving"],
  ["gift-tasting", "ready"],
  ["ribeye-edge", "raw"],
  ["mince-fine", "raw"],
  ["smoked-ribs", "ready"],
  ["kidney", "raw"],
  ["steak-mini", "raw"]
];

const MAP = new Map(ENTRIES.map(([slug, kind]) => [slug, kind]));

export function getProductPhoto(slug: string, productName: string): ProductPhoto | undefined {
  const kind = MAP.get(slug);
  if (!kind) return undefined;
  return {
    src: `/demo/${slug}.jpg`,
    kind,
    alt: `${productName} — ${KIND_LABEL[kind]}, фото ПСК «Оленевод»`
  };
}

export function photoKindLabel(kind: PhotoKind): string {
  return KIND_LABEL[kind];
}
