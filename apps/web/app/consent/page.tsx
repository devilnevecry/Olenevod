import type { Metadata } from "next";
import { LegalDoc } from "@/components/LegalDoc";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Согласие на обработку персональных данных — ПСК «Оленевод»",
    description: "Согласие субъекта на обработку персональных данных для оформления заказов в магазине ПСК «Оленевод».",
    path: "/consent"
  });
}

export default function LegalPage() {
  return <LegalDoc slug="consent" />;
}
