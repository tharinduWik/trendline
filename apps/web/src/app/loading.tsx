export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10" aria-live="polite">
      <div className="h-8 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-72 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        ))}
      </div>
      <span className="sr-only">Loading Trendline stories</span>
    </main>
  );
}
