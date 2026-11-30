'use client';

import React from 'react';
import Link from 'next/link';
import { Eye, Clock } from 'lucide-react';
import type { PublicArticleCard } from '@/lib/public-api';
import { formatPublishedDate } from '@/lib/public-api';
import { Badge } from '../ui/Badge';
import { ImageFallback } from './ImageFallback';
import { BookmarkButton } from './BookmarkButton';
import { ShareButton } from './ShareButton';

export type ArticleData = PublicArticleCard;

export interface ArticleCardProps {
  article: PublicArticleCard;
  variant?: 'featured' | 'standard' | 'horizontal' | 'compact';
  onPreview?: (article: PublicArticleCard) => void;
  priority?: boolean;
  className?: string;
}

function ArticleImage({
  article,
  priority = false,
}: {
  article: PublicArticleCard;
  priority?: boolean;
}) {
  return (
    <ImageFallback
      src={article.heroImage?.url}
      alt={article.heroImage?.altText || article.title}
      width={article.heroImage?.width}
      height={article.heroImage?.height}
      focalPoint={article.heroImage?.focalPoint}
      attribution={article.heroImage?.attribution}
      priority={priority}
      aspectRatio="16/9"
    />
  );
}

function Meta({ article }: { article: PublicArticleCard }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{article.author.name}</span>
      <span aria-hidden="true">•</span>
      <time dateTime={article.publishedAt}>{formatPublishedDate(article.publishedAt)}</time>
      <span aria-hidden="true">•</span>
      <span className="inline-flex items-center gap-1 font-mono">
        <Clock className="h-3 w-3" /> {article.readTimeMinutes} min
      </span>
    </div>
  );
}

function Actions({ article, onPreview }: Pick<ArticleCardProps, 'article' | 'onPreview'>) {
  return (
    <div className="flex items-center gap-1">
      {onPreview && (
        <button
          type="button"
          onClick={() => onPreview(article)}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label={`Quick preview: ${article.title}`}
        >
          <Eye className="h-4 w-4" /> Preview
        </button>
      )}
      <BookmarkButton articleId={article.id} compact />
      <ShareButton slug={article.slug} title={article.title} compact />
    </div>
  );
}

export function ArticleCard({
  article,
  variant = 'standard',
  onPreview,
  priority = false,
  className = '',
}: ArticleCardProps) {
  const href = `/articles/${article.slug}`;
  const badges = (
    <div className="flex flex-wrap items-center gap-2">
      {article.category && <Badge variant="category">{article.category.name}</Badge>}
      {article.isPremium && <Badge variant="gold">Trendline Plus</Badge>}
    </div>
  );

  if (variant === 'featured') {
    return (
      <article
        className={`grid gap-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 lg:grid-cols-12 sm:p-6 ${className}`}
      >
        <Link href={href} className="lg:col-span-7" aria-label={article.title}>
          <ArticleImage article={article} priority={priority} />
        </Link>
        <div className="flex flex-col justify-center gap-4 lg:col-span-5">
          {badges}
          <div>
            <h2 className="font-headline text-3xl font-bold leading-tight sm:text-4xl">
              <Link href={href} className="hover:text-rose-600">
                {article.title}
              </Link>
            </h2>
            {article.subtitle && (
              <p className="mt-2 text-lg text-zinc-600 dark:text-zinc-300">{article.subtitle}</p>
            )}
          </div>
          <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-300 line-clamp-3">
            {article.summary}
          </p>
          <Meta article={article} />
          <Actions article={article} onPreview={onPreview} />
        </div>
      </article>
    );
  }

  if (variant === 'horizontal' || variant === 'compact') {
    return (
      <article
        className={`flex gap-4 border-b border-zinc-200 py-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900/60 ${className}`}
      >
        <Link
          href={href}
          className={variant === 'compact' ? 'w-28 shrink-0' : 'w-40 shrink-0 sm:w-52'}
        >
          <ArticleImage article={article} />
        </Link>
        <div className="min-w-0 flex-1 space-y-2">
          {badges}
          <h3
            className={`${variant === 'compact' ? 'text-base' : 'text-xl'} font-headline font-bold leading-snug`}
          >
            <Link href={href} className="hover:text-rose-600 line-clamp-2">
              {article.title}
            </Link>
          </h3>
          {variant !== 'compact' && (
            <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
              {article.summary}
            </p>
          )}
          <Meta article={article} />
          {variant !== 'compact' && <Actions article={article} onPreview={onPreview} />}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 ${className}`}
    >
      <Link href={href} aria-label={article.title}>
        <ArticleImage article={article} priority={priority} />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {badges}
        <h3 className="font-headline text-xl font-bold leading-snug">
          <Link href={href} className="hover:text-rose-600 line-clamp-2">
            {article.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {article.summary}
        </p>
        <div className="mt-auto space-y-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <Meta article={article} />
          <Actions article={article} onPreview={onPreview} />
        </div>
      </div>
    </article>
  );
}
