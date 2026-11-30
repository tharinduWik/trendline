export default function Loading() {
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-zinc-950 p-5 text-white sm:p-8">
      <div className="trendline-skeleton h-8 w-32 rounded-full" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
        <div className="trendline-skeleton h-7 w-28 rounded-full" />
        <div className="trendline-skeleton mt-5 h-12 max-w-3xl rounded-lg sm:h-16" />
        <div className="trendline-skeleton mt-3 h-5 max-w-xl rounded" />
        <div className="trendline-skeleton mt-8 h-4 w-44 rounded" />
      </div>
    </main>
  );
}
