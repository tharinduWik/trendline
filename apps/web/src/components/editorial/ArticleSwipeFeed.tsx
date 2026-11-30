'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { Clock, ListVideo } from 'lucide-react';
import type { PublicArticleCard } from '@/lib/public-api';

/**
 * A contained, full-screen discovery feed placed after an article. It keeps long-form
 * reporting in the document flow while giving readers the same swipe-forward habit as home.
 */
export function ArticleSwipeFeed({ articles }: { articles: PublicArticleCard[] }) {
  const feedRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onScroll = useCallback(() => {
    const feed = feedRef.current;
    if (!feed || feed.clientHeight === 0) return;
    setActiveIndex(Math.round(feed.scrollTop / feed.clientHeight));
  }, []);

  if (articles.length === 0) return null;

  return (
    <section className="mt-14 border-y border-zinc-800 bg-black text-white sm:mt-20">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-300">
            Keep exploring
          </p>
          <h2 className="mt-1 font-headline text-2xl font-bold">Swipe to the next story</h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-300" aria-live="polite">
          <ListVideo className="h-4 w-4 text-rose-400" />
          {Math.min(activeIndex + 1, articles.length)} / {articles.length}
        </div>
      </div>
      <div
        ref={feedRef}
        onScroll={onScroll}
        className="h-[78svh] snap-y snap-mandatory overflow-y-auto overscroll-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="More stories"
      >
        {articles.map((article, index) => {
          const focalX = (article.heroImage?.focalPoint?.x ?? 0.5) * 100;
          const focalY = (article.heroImage?.focalPoint?.y ?? 0.5) * 100;
          return (
            <article
              key={article.id}
              className="relative flex h-[78svh] snap-start items-end bg-zinc-950"
            >
              {article.heroImage?.url ? (
                <img
                  src={article.heroImage.url}
                  alt=""
                  style={{ objectPosition: `${focalX}% ${focalY}%` }}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(225,29,72,0.55),_transparent_42%),linear-gradient(135deg,_#18181b,_#09090b)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/15" />
              <div className="relative mx-auto w-full max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pb-14">
                <div className="max-w-3xl">
                  <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]">
                    <span className="rounded-full bg-rose-600 px-3 py-1.5 text-white">
                      {article.category?.name || 'Trending'}
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1.5 text-zinc-100 backdrop-blur-sm">
                      Next story
                    </span>
                  </div>
                  <h3 className="font-headline text-3xl font-bold leading-[1.06] sm:text-5xl">
                    {article.title}
                  </h3>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-200 sm:text-lg">
                    {article.excerpt || article.summary}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
                    <span className="font-semibold text-white">{article.author.name}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-4 w-4" /> {article.readTimeMinutes} min read
                    </span>
                  </div>
                  <Link
                    href={`/articles/${article.slug}`}
                    className="mt-7 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    Read this story
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="mx-auto max-w-7xl px-4 py-5 text-center">
        <Link
          href="/"
          className="text-sm font-semibold text-zinc-300 underline underline-offset-4 hover:text-white"
        >
          Return to the full story feed
        </Link>
      </div>
    </section>
  );
}
