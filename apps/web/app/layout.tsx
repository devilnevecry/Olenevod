import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieBanner } from "@/components/CookieBanner";
import { getSettings } from "@/lib/store";

export function generateMetadata(): Metadata {
  const s = getSettings();
  return {
    title: `${s.brand} — оленина с доставкой по России`,
    description: "Стейки, фарш и деликатесы из северного оленя. Доставка в термобоксах по всей России, КБЖУ на каждый товар.",
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    openGraph: {
      title: `${s.brand} — оленина с доставкой по России`,
      description: "Стейки и деликатесы из оленины в термобоксах по всей России.",
      locale: "ru_RU",
      type: "website"
    },
    icons: { icon: "/favicon.svg" }
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  return (
    <html lang="ru">
      <body>
        <CartProvider>
          <Header brand={s.brand} />
          <main>{children}</main>
          <Footer />
          <CookieBanner metrikaId={s.yandexMetrikaId} />
        </CartProvider>
      </body>
    </html>
  );
}
