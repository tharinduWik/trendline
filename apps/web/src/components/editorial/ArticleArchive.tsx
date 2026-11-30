'use client';

import { useState } from 'react';
import type { Pagination, PublicArticleCard, PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';
import { ArticleCard } from './ArticleCard';
import { ArticlePreviewModal } from './ArticlePreviewModal';
import { AdPlaceholder } from './AdPlaceholder';
import { ImageFallback } from './ImageFallback';
import { DiscoveryFeed } from './DiscoveryFeed';

export function ArticleArchive({
  eyebrow,
  title,
  description,
  articles,
  categories,
  pagination,
  basePath,
  profileImage,
  discoveryMode = false,
  searchQuery,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  articles: PublicArticleCard[];
  categories: PublicTaxonomy[];
  pagination?: Pagination;
  basePath: string;
  profileImage?: PublicTaxonomy['image'];
  discoveryMode?: boolean;
  searchQuery?: string;
}) {
  const [preview, setPreview] = useState<PublicArticleCard | null>(null);
  const pageHref = (page: number) => `${basePath}${basePath.includes('?') ? '' : '?'}page=${page}`;
  return (
    <PublicSiteShell categories={categories}>
      <main className="flex-1 pb-10">
        <header className="relative overflow-hidden border-b border-zinc-800 bg-zinc-950 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(225,29,72,0.35),_transparent_43%)]" />
          <div className="relative mx-auto grid w-full max-w-7xl gap-6 px-4 py-11 sm:grid-cols-[1fr_auto] sm:items-center sm:py-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">
                {eyebrow}
              </p>
              <h1 className="mt-2 font-headline text-4xl font-bold sm:text-5xl">{title}</h1>
              {description && (
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-zinc-300">
                  {description}
                </p>
              )}
              {searchQuery !== undefined && (
                <form action="/search" className="mt-6 flex max-w-xl gap-2" role="search">
                  <label className="sr-only" htmlFor="site-search">
                    Search published stories
                  </label>
                  <input
                    id="site-search"
                    name="q"
                    type="search"
                    defaultValue={searchQuery}
                    minLength={2}
                    maxLength={80}
                    placeholder="Search headlines, people, and topics"
                    className="min-w-0 flex-1 rounded-full border border-white/30 bg-white/10 px-4 py-3 text-base text-white placeholder:text-zinc-300 focus:border-white focus:outline-none"
                  />
                  <button
                    className="rounded-full bg-white px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-rose-100"
                    type="submit"
                  >
                    Search
                  </button>
                </form>
              )}
            </div>
            {profileImage && (
              <div className="w-36 overflow-hidden rounded-full">
                <ImageFallback
                  src={profileImage.url}
                  alt={profileImage.altText}
                  width={profileImage.width}
                  height={profileImage.height}
                  focalPoint={profileImage.focalPoint}
                  attribution={profileImage.attribution}
                  aspectRatio="1/1"
                />
              </div>
            )}
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:pt-10">
          <AdPlaceholder format="leaderboard" />
          {articles.length > 0 && discoveryMode ? (
            <section aria-label={`${title} story feed`}>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-600">
                    Story feed
                  </p>
                  <h2 className="mt-1 font-headline text-2xl font-bold">Swipe through coverage</h2>
                </div>
                <p className="text-sm text-zinc-500">Tap Preview to read more</p>
              </div>
              <DiscoveryFeed articles={articles} onPreview={setPreview} />
            </section>
          ) : articles.length > 0 ? (
            <>
              <section aria-label="Leading story">
                <div className="mb-4 flex items-center gap-3">
                  <span className="h-px w-8 bg-rose-600" />
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-600">
                    Leading story
                  </p>
                </div>
                <ArticleCard
                  article={articles[0]!}
                  variant="featured"
                  onPreview={setPreview}
                  priority
                />
              </section>
              {articles.length > 1 && (
                <section className="mt-10" aria-label="More stories">
                  <div className="mb-5 border-b border-zinc-200 pb-3 dark:border-zinc-800">
                    <h2 className="font-headline text-2xl font-bold">More to read</h2>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {articles.slice(1).map(article => (
                      <ArticleCard key={article.id} article={article} onPreview={setPreview} />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="rounded-lg border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-headline text-2xl font-bold">No published stories yet</h2>
              <p className="mt-2 text-zinc-600 dark:text-zinc-300">
                Only eligible published revisions appear on this page.
              </p>
            </section>
          )}
          {pagination && pagination.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex justify-center gap-3">
              {pagination.page > 1 && (
                <a
                  className="rounded border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold hover:border-rose-600 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900"
                  href={pageHref(pagination.page - 1)}
                >
                  Previous
                </a>
              )}
              <span className="px-4 py-2 text-sm text-zinc-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              {pagination.page < pagination.totalPages && (
                <a
                  className="rounded border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold hover:border-rose-600 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900"
                  href={pageHref(pagination.page + 1)}
                >
                  Next
                </a>
              )}
            </nav>
          )}
        </div>
      </main>
      <ArticlePreviewModal
        article={preview}
        isOpen={Boolean(preview)}
        onClose={() => setPreview(null)}
      />
    </PublicSiteShell>
  );
}
