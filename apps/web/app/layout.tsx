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
      type: "website",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Оленевод — оленина из Воркуты с доставкой по всей России" }]
    },
    icons: { icon: "/favicon.svg", apple: "/icon-192.png" }
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  const orgLd = {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    name: s.legalName,
    brand: s.brand,
    taxID: s.inn,
    identifier: s.ogrn,
    address: {
      "@type": "PostalAddress",
      postalCode: "169905",
      addressCountry: "RU",
      addressRegion: "Республика Коми",
      addressLocality: "Воркута",
      streetAddress: "ул. Оленьсовхозная, д. 8"
    },
    geo: { "@type": "GeoCoordinates", latitude: 67.4989, longitude: 64.0423 },
    email: s.email,
    telephone: s.phone
  };
  return (
    <html lang="ru">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
        <CartProvider>
          <Header brand={s.brand} />
          <main>{children}</main>
          <Footer />
          <CookieBanner metrikaId={s.yandexMetrikaId} googleId={s.googleAnalyticsId} />
        </CartProvider>
      </body>
    </html>
  );
}
