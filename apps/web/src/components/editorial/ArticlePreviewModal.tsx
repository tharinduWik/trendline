'use client';

import React from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ImageFallback } from './ImageFallback';
import type { ArticleData } from './ArticleCard';
import { BookmarkButton } from './BookmarkButton';
import { ShareButton } from './ShareButton';
import { formatPublishedDate } from '@/lib/public-api';

export interface ArticlePreviewModalProps {
  article: ArticleData | null;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Stage 2 — Accessible Quick Article Preview Modal
 * Preserves reader scroll position on the feed while offering immediate reading
 * and a direct link to the full Stage 3 permanent SEO URL.
 */
export function ArticlePreviewModal({ article, isOpen, onClose }: ArticlePreviewModalProps) {
  if (!article) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title="Article quick preview"
      description="A public excerpt from the currently published article revision."
    >
      <div className="space-y-4">
        {/* Cover Image */}
        <ImageFallback
          src={article.heroImage?.url}
          alt={article.heroImage?.altText || article.title}
          width={article.heroImage?.width}
          height={article.heroImage?.height}
          focalPoint={article.heroImage?.focalPoint}
          aspectRatio="16/9"
          attribution={article.heroImage?.attribution}
        />

        {/* Category & Status */}
        <div className="flex items-center gap-2 pt-1">
          {article.category && <Badge variant="category">{article.category.name}</Badge>}
          {article.isPremium && <Badge variant="gold">Trendline Plus</Badge>}
        </div>

        {/* Headline */}
        <h2 className="text-2xl sm:text-3xl font-bold font-headline text-zinc-950 dark:text-zinc-50 leading-tight">
          {article.title}
        </h2>
        {article.subtitle && (
          <p className="text-base text-zinc-600 dark:text-zinc-300">{article.subtitle}</p>
        )}

        {/* Metadata Strip */}
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 py-2 border-y border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-900 dark:text-zinc-200">
              {article.author.name}
            </span>
            <span>&bull;</span>
            <span>{formatPublishedDate(article.publishedAt)}</span>
            <span>&bull;</span>
            <span className="flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5" />
              {article.readTimeMinutes} min read
            </span>
          </div>

          <div className="flex items-center gap-2">
            <BookmarkButton articleId={article.id} compact />
            <ShareButton slug={article.slug} title={article.title} compact />
          </div>
        </div>

        {/* Excerpt Content (Stage 2 Partial Read) */}
        <div className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-3 font-serif">
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            {article.excerpt || article.summary}
          </p>
          {article.isPremium && (
            <p className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              This is a Trendline Plus story. The full body is available only after server-side
              entitlement verification.
            </p>
          )}
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Back to Feed
          </Button>

          <Link href={`/articles/${article.slug}`}>
            <Button variant="crimson" size="md" className="gap-2">
              <span>Read Full Article</span>
            </Button>
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
