import { notFound } from "next/navigation";
import { LEGAL_PAGES } from "@/lib/store";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return Object.keys(LEGAL_PAGES).map((slug) => ({ slug }));
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug];
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="text-3xl font-bold md:text-4xl">{page.title}</h1>
      <p className="mt-3 inline-block rounded-full bg-bgalt px-4 py-2 text-sm font-medium text-accent">Шаблон — проверьте у юриста перед публикацией</p>
      <div className="prose-measure mt-8 space-y-4 leading-relaxed text-ink2">
        {page.body.split(/\n\n+/).map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </article>
  );
}
