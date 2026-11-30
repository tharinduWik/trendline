'use client';

import { useEffect, useState } from 'react';
import type { PublicArticleCard, PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';
import { ArticleCard } from './ArticleCard';
import { PublicPageHero } from './PublicPageHero';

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
      <PublicPageHero
        eyebrow="Your reading list"
        title="Saved stories"
        description="Keep the reporting you want to return to in one focused place."
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:py-12">
        {loading ? (
          <p className="mt-10">Loading saved stories…</p>
        ) : items.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(item => (
              <ArticleCard key={item.id} article={item.article} />
            ))}
          </div>
        ) : (
          <div className="mt-2 rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="font-headline text-2xl font-bold">No saved stories</h2>
            <p className="mt-2 text-zinc-500">Use the save control on any published article.</p>
          </div>
        )}
      </main>
    </PublicSiteShell>
  );
}
