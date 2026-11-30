'use client';

import { useCallback, useRef, useState } from 'react';
import { Clock, Eye } from 'lucide-react';
import type { PublicArticleCard } from '@/lib/public-api';

export function DiscoveryFeed({
  articles,
  onPreview,
}: {
  articles: PublicArticleCard[];
  onPreview: (article: PublicArticleCard) => void;
}) {
  const feedRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const onScroll = useCallback(() => {
    const feed = feedRef.current;
    if (!feed || feed.clientHeight === 0) return;
    setActiveIndex(Math.round(feed.scrollTop / feed.clientHeight));
  }, []);

  return (
    <div
      ref={feedRef}
      onScroll={onScroll}
      className="h-[78svh] touch-pan-y snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Swipe through stories"
    >
      {articles.map((article, index) => {
        const focalX = (article.heroImage?.focalPoint?.x ?? 0.5) * 100;
        const focalY = (article.heroImage?.focalPoint?.y ?? 0.5) * 100;
        return (
          <article
            key={article.id}
            className="relative flex h-[78svh] snap-start snap-always items-end overflow-hidden bg-zinc-950 [scroll-snap-stop:always]"
          >
            {article.heroImage?.url ? (
              <img
                src={article.heroImage.url}
                alt=""
                loading={index === 0 ? 'eager' : 'lazy'}
                style={{ objectPosition: `${focalX}% ${focalY}%` }}
                className={`absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out motion-reduce:transition-none ${activeIndex === index ? 'scale-100' : 'scale-[1.03]'}`}
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(225,29,72,0.55),_transparent_45%),#18181b]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/10" />
            <div
              className={`relative w-full px-5 pb-9 transition-all duration-300 ease-out motion-reduce:transition-none sm:px-8 ${activeIndex === index ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-80'}`}
            >
              <div className="mx-auto max-w-4xl">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]">
                  <span className="rounded-full bg-rose-600 px-3 py-1.5 text-white">
                    {article.category?.name || 'Trending'}
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1.5 text-zinc-200 backdrop-blur-sm">
                    {index + 1} / {articles.length}
                  </span>
                </div>
                <h2 className="mt-4 max-w-3xl font-headline text-3xl font-bold leading-[1.06] text-white sm:text-5xl">
                  {article.title}
                </h2>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-200 line-clamp-2">
                  {article.excerpt || article.summary}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
                  <span className="font-semibold text-white">{article.author.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {article.readTimeMinutes} min
                  </span>
                  <button
                    type="button"
                    onClick={() => onPreview(article)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-zinc-950 transition-transform hover:scale-[1.02] active:scale-95 motion-reduce:transition-none"
                  >
                    <Eye className="h-4 w-4" /> Preview
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
