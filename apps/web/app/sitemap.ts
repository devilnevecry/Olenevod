import type { MetadataRoute } from "next";
import { CITIES } from "@venison/core";
import { getStore, CATEGORIES } from "@/lib/store";
import { siteBase, citySlug } from "@/lib/seo";

// Only public, published pages. Strictly excludes /admin, /cart, /checkout, /account.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteBase();
  const store = getStore();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORIES.map((c) => ({ url: `${base}/catalog?category=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...store.products.map((p) => ({ url: `${base}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${base}/horeca`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/contacts`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/delivery`, changeFrequency: "weekly", priority: 0.8 },
    ...CITIES.map((c) => ({ url: `${base}/delivery/${encodeURIComponent(citySlug(c.name))}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: `${base}/offer`, priority: 0.3 },
    { url: `${base}/privacy`, priority: 0.3 },
    { url: `${base}/consent`, priority: 0.3 }
  ];
}
