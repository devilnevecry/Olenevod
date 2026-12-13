import type { Metadata } from "next";
import { LegalDoc } from "@/components/LegalDoc";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Политика персональных данных — ПСК «Оленевод»",
    description: "Политика обработки персональных данных по 152-ФЗ: цели, основания, сроки хранения, локализация в РФ, отзыв согласия.",
    path: "/privacy"
  });
}

export default function LegalPage() {
  return <LegalDoc slug="privacy" />;
}
