import { LEGAL_PAGES, renderLegalBody } from "@venison/core";
import { getSettings } from "@/lib/store";
import { notFound } from "next/navigation";

export function LegalDoc({ slug }: { slug: string }) {
  const page = LEGAL_PAGES[slug];
  if (!page) notFound();
  const settings = getSettings();
  const body = renderLegalBody(page.body, settings);
  return (
    <article className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="text-3xl font-bold md:text-4xl">{page.title}</h1>
      <p className="mt-3 inline-block rounded-full bg-bgalt px-4 py-2 text-sm font-medium text-accent">Шаблон — проверьте у юриста перед публикацией</p>
      <div className="prose-measure mt-8 space-y-4 leading-relaxed text-ink2">
        {body.split(/\n\n+/).map((para, i) => <p key={i}>{para}</p>)}
      </div>
      <p className="mt-10 text-sm text-ink2">
        {settings.legalName} · ИНН {settings.inn} · ОГРН {settings.ogrn} · КПП {settings.kpp} · {settings.address}
      </p>
    </article>
  );
}
