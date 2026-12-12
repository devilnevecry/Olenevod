import type { MetadataRoute } from "next";
import { getStore } from "@/lib/store";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const store = getStore();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "daily", priority: 0.9 },
    ...store.products.map((p) => ({ url: `${base}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${base}/info/offer`, priority: 0.3 },
    { url: `${base}/info/privacy`, priority: 0.3 },
    { url: `${base}/info/delivery`, priority: 0.3 }
  ];
}
