import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/store";

export default function manifest(): MetadataRoute.Manifest {
  const s = getSettings();
  return {
    name: `${s.legalName} — ${s.brand}`,
    short_name: s.brand,
    description: "Оленина из Воркуты с доставкой по всей России в термобоксах",
    start_url: "/",
    display: "standalone",
    background_color: "#FBFBF9",
    theme_color: "#0B0B0C",
    lang: "ru",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" }
    ]
  };
}
