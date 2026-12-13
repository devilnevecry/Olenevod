import type { Metadata } from "next";
import { getSettings } from "./store";

export function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function citySlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export function pageMetadata(input: { title: string; description: string; path: string }): Metadata {
  const s = getSettings();
  const url = `${siteBase()}${input.path}`;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: s.brand,
      locale: "ru_RU",
      type: "website"
    },
    twitter: { card: "summary_large_image", title: input.title, description: input.description }
  };
}
