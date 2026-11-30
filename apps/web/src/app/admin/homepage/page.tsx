'use client';

import React, { useEffect, useState } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';

interface PublishedArticle {
  _id: string;
  title: string;
  slug: string;
}

interface Placement {
  articleId: string;
  homepageVisible: boolean;
  featureRank?: number;
  breakingRank?: number;
  trendingRank?: number;
  relatedArticleIds: string[];
}

const emptyPlacement = (articleId: string): Placement => ({
  articleId,
  homepageVisible: true,
  relatedArticleIds: [],
});

export default function HomepageDeskPage() {
  const [articles, setArticles] = useState<PublishedArticle[]>([]);
  const [placements, setPlacements] = useState<Record<string, Placement>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/editorial/articles?status=PUBLISHED&limit=50').then(response =>
        response.json(),
      ),
      fetch('/api/v1/editorial/article-presentations').then(response => response.json()),
    ])
      .then(([articlePayload, placementPayload]) => {
        if (articlePayload.error) throw new Error(articlePayload.error.message);
        if (placementPayload.error) throw new Error(placementPayload.error.message);
        const next: Record<string, Placement> = {};
        for (const item of (placementPayload.data || []) as Placement[]) {
          next[String(item.articleId)] = {
            ...item,
            articleId: String(item.articleId),
            relatedArticleIds: (item.relatedArticleIds || []).map(String),
          };
        }
        setArticles(articlePayload.data || []);
        setPlacements(next);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : 'Unable to load desk.'));
  }, []);

  const update = (articleId: string, changes: Partial<Placement>) => {
    setPlacements(current => ({
      ...current,
      [articleId]: { ...(current[articleId] || emptyPlacement(articleId)), ...changes },
    }));
  };

  const save = async (articleId: string) => {
    setBusyId(articleId);
    setError(null);
    setMessage(null);
    const placement = placements[articleId] || emptyPlacement(articleId);
    try {
      const response = await fetch(`/api/v1/editorial/articles/${articleId}/presentation`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          homepageVisible: placement.homepageVisible,
          featureRank: placement.featureRank || null,
          breakingRank: placement.breakingRank || null,
          trendingRank: placement.trendingRank || null,
          relatedArticleIds: placement.relatedArticleIds,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message || 'Unable to save placement.');
      setMessage('Homepage presentation saved and audited.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save placement.');
    } finally {
      setBusyId(null);
    }
  };

  const rankInput = (
    articleId: string,
    field: 'featureRank' | 'breakingRank' | 'trendingRank',
    label: string,
  ) => {
    const value = placements[articleId]?.[field];
    return (
      <label className="text-xs font-semibold text-zinc-300">
        {label}
        <input
          type="number"
          min={1}
          max={100}
          value={value || ''}
          onChange={event =>
            update(articleId, {
              [field]: event.target.value ? Number(event.target.value) : undefined,
            })
          }
          className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
          placeholder="Not selected"
        />
      </label>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100">
      <AdminHeader
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Homepage Desk' }]}
        title="Homepage Desk"
      />
      <div className="flex">
        <AdminSidebar />
        <main className="min-w-0 flex-1 p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <p className="max-w-3xl text-sm leading-relaxed text-zinc-400">
              Presentation metadata controls placement only. Article text and the immutable
              published revision are never changed here. Blank ranks remove a placement; lower ranks
              appear first.
            </p>
            {message && (
              <p className="mt-4 rounded bg-emerald-950 p-3 text-emerald-200">{message}</p>
            )}
            {error && <p className="mt-4 rounded bg-red-950 p-3 text-red-200">{error}</p>}
            <div className="mt-6 space-y-4">
              {articles.length === 0 ? (
                <div className="rounded border border-zinc-700 p-8 text-center text-zinc-400">
                  No published articles are available for placement.
                </div>
              ) : (
                articles.map(article => {
                  const placement = placements[article._id] || emptyPlacement(article._id);
                  return (
                    <section
                      key={article._id}
                      className="rounded-lg border border-zinc-700 bg-zinc-950 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h2 className="font-headline text-xl font-bold">{article.title}</h2>
                          <p className="mt-1 font-mono text-xs text-zinc-500">/{article.slug}</p>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={placement.homepageVisible}
                            onChange={event =>
                              update(article._id, { homepageVisible: event.target.checked })
                            }
                          />
                          Visible on homepage
                        </label>
                      </div>
                      <div className="mt-5 grid gap-4 sm:grid-cols-3">
                        {rankInput(article._id, 'featureRank', 'Feature rank')}
                        {rankInput(article._id, 'breakingRank', 'Breaking rank')}
                        {rankInput(article._id, 'trendingRank', 'Editorial selection rank')}
                      </div>
                      <label className="mt-4 block text-xs font-semibold text-zinc-300">
                        Explicit related stories
                        <select
                          multiple
                          value={placement.relatedArticleIds}
                          onChange={event =>
                            update(article._id, {
                              relatedArticleIds: Array.from(
                                event.currentTarget.selectedOptions,
                                option => option.value,
                              ).slice(0, 8),
                            })
                          }
                          className="mt-1 h-28 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
                        >
                          {articles
                            .filter(candidate => candidate._id !== article._id)
                            .map(candidate => (
                              <option key={candidate._id} value={candidate._id}>
                                {candidate.title}
                              </option>
                            ))}
                        </select>
                      </label>
                      <Button
                        className="mt-4"
                        variant="crimson"
                        onClick={() => save(article._id)}
                        disabled={busyId === article._id}
                      >
                        {busyId === article._id ? 'Savingâ€¦' : 'Save presentation'}
                      </Button>
                    </section>
                  );
                })
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
