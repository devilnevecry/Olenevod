export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-12 md:py-16" aria-busy="true" aria-label="Загрузка товара">
      <div className="h-5 w-72 rounded bg-bgalt motion-safe:animate-pulse" />
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="card aspect-[400/260] motion-safe:animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 w-3/4 rounded-xl bg-bgalt motion-safe:animate-pulse" />
          <div className="h-5 w-full rounded bg-bgalt motion-safe:animate-pulse" />
          <div className="h-5 w-2/3 rounded bg-bgalt motion-safe:animate-pulse" />
          <div className="h-12 w-56 rounded-full bg-bgalt motion-safe:animate-pulse" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-bgalt motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
