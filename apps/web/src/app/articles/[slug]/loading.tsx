export default function ArticleLoading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10">
      <div className="trendline-skeleton h-10 w-32 rounded-full" />
      <div className="trendline-skeleton mt-10 h-14 max-w-4xl rounded-lg sm:h-20" />
      <div className="trendline-skeleton mt-4 h-6 max-w-2xl rounded" />
      <div className="trendline-skeleton mt-8 aspect-video w-full rounded-xl" />
      <div className="mx-auto mt-10 max-w-[46rem] space-y-4">
        <div className="trendline-skeleton h-5 rounded" />
        <div className="trendline-skeleton h-5 rounded" />
        <div className="trendline-skeleton h-5 w-4/5 rounded" />
      </div>
    </main>
  );
}
