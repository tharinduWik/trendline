'use client';

import { useEffect, useState } from 'react';
import type { PublicArticleCard, PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';
import { ArticleCard } from './ArticleCard';

interface SavedItem {
  id: string;
  createdAt: string;
  article: PublicArticleCard;
}

export function SavedArticles({ categories }: { categories: PublicTaxonomy[] }) {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch('/api/v1/account/bookmarks')
      .then(response => {
        if (response.status === 401) {
          window.location.assign('/login?callbackUrl=/saved');
          return null;
        }
        return response.json();
      })
      .then(payload => setItems(payload?.data || []))
      .finally(() => setLoading(false));
  }, []);
  return (
    <PublicSiteShell categories={categories}>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10">
        <h1 className="font-headline text-4xl font-bold">Saved stories</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-300">
          Published articles saved to your Trendline account.
        </p>
        {loading ? (
          <p className="mt-10">Loading saved stories…</p>
        ) : items.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(item => (
              <ArticleCard key={item.id} article={item.article} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-headline text-2xl font-bold">No saved stories</h2>
            <p className="mt-2 text-zinc-500">Use the save control on any published article.</p>
          </div>
        )}
      </main>
    </PublicSiteShell>
  );
}
