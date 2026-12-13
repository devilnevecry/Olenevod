import type { Metadata } from "next";
import { LegalDoc } from "@/components/LegalDoc";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Публичная оферта — ПСК «Оленевод»",
    description: "Публичная оферта дистанционной продажи оленины ПСК «Оленевод»: температурный режим, оплата, возврат по ПП РФ № 2463.",
    path: "/offer"
  });
}

export default function LegalPage() {
  return <LegalDoc slug="offer" />;
}
