export default function CatalogLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20" aria-busy="true" aria-label="Загрузка каталога">
      <div className="h-10 w-64 rounded-xl bg-bgalt motion-safe:animate-pulse" />
      <div className="mt-4 h-5 w-96 max-w-full rounded-lg bg-bgalt motion-safe:animate-pulse" />
      <div className="card mt-8 h-36 motion-safe:animate-pulse" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="aspect-[400/260] bg-bgalt motion-safe:animate-pulse" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-3/4 rounded bg-bgalt motion-safe:animate-pulse" />
              <div className="h-4 w-1/2 rounded bg-bgalt motion-safe:animate-pulse" />
              <div className="h-6 w-1/3 rounded bg-bgalt motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
