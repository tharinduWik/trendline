'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import type { PublicArticleCard } from '@/lib/public-api';

export function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicArticleCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/v1/public/search?q=${encodeURIComponent(query)}&limit=5`,
          {
            signal: controller.signal,
          },
        );
        const payload = (await response.json()) as { data?: PublicArticleCard[] };
        setResults(response.ok ? payload.data || [] : []);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [isOpen, query]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (query.trim().length >= 2) window.location.assign(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="xl"
      title="Search Trendline"
      description="Search published headlines, excerpts, tags, categories, and celebrity coverage."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <Input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search published entertainment news"
            className="pl-10 text-base h-12"
            maxLength={80}
            autoFocus
          />
        </div>
        <div aria-live="polite" className="min-h-20">
          {loading ? (
            <p className="text-sm text-zinc-500">Searching published stories…</p>
          ) : results.length > 0 ? (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {results.map(article => (
                <li key={article.id}>
                  <Link
                    href={`/articles/${article.slug}`}
                    onClick={onClose}
                    className="block py-3 hover:text-rose-600"
                  >
                    <span className="text-xs uppercase tracking-wide text-rose-600">
                      {article.category?.name || 'Entertainment'}
                    </span>
                    <span className="block font-headline text-lg font-bold">{article.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : query.trim().length >= 2 ? (
            <p className="text-sm text-zinc-500">No published stories match this search.</p>
          ) : (
            <p className="text-sm text-zinc-500">Enter at least two characters to search.</p>
          )}
        </div>
      </form>
    </Dialog>
  );
}
