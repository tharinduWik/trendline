'use client';

import React from 'react';
import { ArticleCard, type ArticleData } from './ArticleCard';
import { TrendingUp } from 'lucide-react';

export interface TrendingListProps {
  articles: ArticleData[];
  onPreview?: (article: ArticleData) => void;
  className?: string;
}

export function TrendingList({ articles, onPreview, className = '' }: TrendingListProps) {
  return (
    <div
      className={`p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg ${className}`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800 mb-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-50 flex items-center gap-2 font-sans">
          <TrendingUp className="w-4 h-4 text-rose-600" />
          Editorial selection
        </h3>
        <span className="text-[10px] font-mono text-zinc-400 uppercase">Published stories</span>
      </div>

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {articles.slice(0, 5).map(article => (
          <ArticleCard key={article.id} article={article} variant="compact" onPreview={onPreview} />
        ))}
      </div>
    </div>
  );
}
