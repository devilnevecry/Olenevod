import { LegalDoc } from "@/components/LegalDoc";
import { LEGAL_PAGES } from "@/lib/store";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return Object.keys(LEGAL_PAGES).map((slug) => ({ slug }));
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LegalDoc slug={slug} />;
}
