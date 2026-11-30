'use client';

import { useState } from 'react';
import type { Pagination, PublicArticleCard, PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';
import { ArticleCard } from './ArticleCard';
import { ArticlePreviewModal } from './ArticlePreviewModal';
import { AdPlaceholder } from './AdPlaceholder';
import { ImageFallback } from './ImageFallback';

export function ArticleArchive({
  eyebrow,
  title,
  description,
  articles,
  categories,
  pagination,
  basePath,
  profileImage,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  articles: PublicArticleCard[];
  categories: PublicTaxonomy[];
  pagination?: Pagination;
  basePath: string;
  profileImage?: PublicTaxonomy['image'];
}) {
  const [preview, setPreview] = useState<PublicArticleCard | null>(null);
  const pageHref = (page: number) => `${basePath}${basePath.includes('?') ? '' : '?'}page=${page}`;
  return (
    <PublicSiteShell categories={categories}>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10">
        <header className="grid max-w-4xl gap-6 border-b-2 border-zinc-950 pb-6 dark:border-white sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">{eyebrow}</p>
            <h1 className="mt-2 font-headline text-4xl font-bold sm:text-5xl">{title}</h1>
            {description && (
              <p className="mt-4 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">
                {description}
              </p>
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
        </header>
        <AdPlaceholder format="leaderboard" />
        {articles.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map(article => (
              <ArticleCard key={article.id} article={article} onPreview={setPreview} />
            ))}
          </div>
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
              <a className="rounded border px-4 py-2" href={pageHref(pagination.page - 1)}>
                Previous
              </a>
            )}
            <span className="px-4 py-2 text-sm text-zinc-500">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            {pagination.page < pagination.totalPages && (
              <a className="rounded border px-4 py-2" href={pageHref(pagination.page + 1)}>
                Next
              </a>
            )}
          </nav>
        )}
      </main>
      <ArticlePreviewModal
        article={preview}
        isOpen={Boolean(preview)}
        onClose={() => setPreview(null)}
      />
    </PublicSiteShell>
  );
}
