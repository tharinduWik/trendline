'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { FilePlus, Search, Eye, Edit3, History, AlertCircle, FileText } from 'lucide-react';

interface ArticleItem {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  status: string;
  isPremium: boolean;
  isFeatured: boolean;
  version: number;
  publishedVersion?: number;
  readTimeMinutes: number;
  createdAt: string;
  updatedAt: string;
  categoryId?: { _id: string; name: string };
  author?: { name: string; email: string };
}

function ArticlesContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const userRole = (session?.user as any)?.role || 'reader';
  const isReviewer = ['editor', 'admin', 'super_admin'].includes(userRole);

  const initialStatus = searchParams?.get('status') || '';
  const initialMine = searchParams?.get('mine') === 'true';

  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [status, setStatus] = useState(initialStatus);
  const [mine, setMine] = useState(initialMine);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isPremium, setIsPremium] = useState<string>('');
  const [sort, setSort] = useState('-updatedAt');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Categories for filter
  const [categories, setCategories] = useState<Array<{ _id: string; name: string }>>([]);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (status) query.set('status', status);
      if (mine) query.set('mine', 'true');
      if (search.trim()) query.set('search', search.trim());
      if (categoryId) query.set('categoryId', categoryId);
      if (isPremium) query.set('isPremium', isPremium);
      if (sort) query.set('sort', sort);
      query.set('page', page.toString());
      query.set('limit', '15');

      const res = await fetch(`/api/v1/editorial/articles?${query.toString()}`);
      const data = await res.json();

      if (data.error) throw new Error(data.error.message);

      setArticles(data.data || []);
      setTotal(data.meta?.total || 0);
      setTotalPages(data.meta?.totalPages || 1);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch articles');
      setLoading(false);
    }
  }, [status, mine, search, categoryId, isPremium, sort, page]);

  useEffect(() => {
    fetch('/api/v1/editorial/categories')
      .then(r => r.json())
      .then(r => {
        if (r.data) setCategories(r.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const clearFilters = () => {
    setStatus('');
    setMine(false);
    setSearch('');
    setCategoryId('');
    setIsPremium('');
    setSort('-updatedAt');
    setPage(1);
  };

  const statusTabs = [
    { label: 'All Articles', value: '' },
    { label: 'Drafts', value: 'DRAFT' },
    { label: 'Pending Review', value: 'PENDING_REVIEW' },
    { label: 'Changes Required', value: 'CHANGES_REQUIRED' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Published', value: 'PUBLISHED' },
  ];

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-serif tracking-tight text-white">
                  Article Management
                </h1>
                <p className="text-xs text-zinc-400">
                  Manage, edit, review, and organize newsroom articles ({total} total records)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/admin/articles/create">
                  <Button variant="crimson" size="sm">
                    <FilePlus className="w-4 h-4 mr-1.5" />
                    Create Article
                  </Button>
                </Link>
              </div>
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1 border-b border-zinc-800 overflow-x-auto pb-px">
              {statusTabs.map(tab => {
                const isActive = status === tab.value;
                return (
                  <button
                    key={tab.label}
                    onClick={() => {
                      setStatus(tab.value);
                      setPage(1);
                    }}
                    className={`px-3 py-2 text-xs font-medium rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
                      isActive
                        ? 'border-rose-500 text-white bg-zinc-900 font-semibold'
                        : 'border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Filter Bar */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row items-center gap-3 justify-between">
              {/* Search */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search headline or slug..."
                  value={search}
                  onChange={e => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <select
                  value={categoryId}
                  onChange={e => {
                    setCategoryId(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-rose-500"
                >
                  <option value="">All Categories</option>
                  {categories.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={isPremium}
                  onChange={e => {
                    setIsPremium(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-rose-500"
                >
                  <option value="">All Tiers</option>
                  <option value="false">Free Content</option>
                  <option value="true">Plus Premium</option>
                </select>

                <select
                  value={sort}
                  onChange={e => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-rose-500"
                >
                  <option value="-updatedAt">Last Updated</option>
                  <option value="-createdAt">Newest Created</option>
                  <option value="title">Headline (A-Z)</option>
                  <option value="-version">Highest Revision</option>
                </select>

                {(status || mine || search || categoryId || isPremium) && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Articles Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-xs text-zinc-400">Loading articles...</div>
              ) : articles.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <FileText className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-300">No articles found</p>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                    No articles match your current filter criteria. Create a new article or adjust
                    your search filters.
                  </p>
                  <Link href="/admin/articles/create">
                    <Button variant="secondary" size="sm">
                      Create First Article
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Headline / Details</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Author</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Access</th>
                        <th className="py-3 px-4">Rev</th>
                        <th className="py-3 px-4">Updated</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60">
                      {articles.map(art => (
                        <tr key={art._id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="py-3 px-4 max-w-xs sm:max-w-md">
                            <div className="font-semibold text-zinc-100 line-clamp-1">
                              {art.title}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono truncate">
                              /article/{art.slug}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-zinc-300">
                            {art.categoryId?.name || 'General'}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-zinc-300">
                            {art.author?.name || 'Staff Writer'}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge
                              variant={
                                art.status === 'APPROVED'
                                  ? 'success'
                                  : art.status === 'PENDING_REVIEW'
                                    ? 'warning'
                                    : art.status === 'CHANGES_REQUIRED'
                                      ? 'crimson'
                                      : 'outline'
                              }
                            >
                              {art.status.replace('_', ' ')}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {art.isPremium ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-300 text-[10px] font-semibold">
                                PLUS
                              </span>
                            ) : (
                              <span className="text-[10px] text-zinc-500 font-mono">FREE</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-zinc-400">
                            v{art.version}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-[11px] text-zinc-400">
                            {new Date(art.updatedAt).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Preview */}
                              <Link href={`/admin/articles/${art._id}/preview`} target="_blank">
                                <button
                                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                                  title="Preview"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </Link>
                              {/* Revisions */}
                              <Link href={`/admin/articles/${art._id}/revisions`}>
                                <button
                                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                                  title="Revisions"
                                >
                                  <History className="w-3.5 h-3.5" />
                                </button>
                              </Link>
                              {/* Edit */}
                              <Link href={`/admin/articles/${art._id}/edit`}>
                                <button
                                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                                  title="Edit"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </Link>
                              {/* Review Action if in review */}
                              {art.status === 'PENDING_REVIEW' && isReviewer && (
                                <Link href={`/admin/articles/${art._id}/review`}>
                                  <button
                                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[10px] transition-colors"
                                    title="Review Workspace"
                                  >
                                    Review
                                  </button>
                                </Link>
                              )}
                              {/* Publish Action if Approved */}
                              {art.status === 'APPROVED' && (
                                <Link href={`/admin/articles/${art._id}/publish`}>
                                  <button
                                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[10px] transition-colors flex items-center gap-1"
                                    title="Publishing Desk"
                                  >
                                    Publish
                                  </button>
                                </Link>
                              )}
                              {/* Published Link */}
                              {art.status === 'PUBLISHED' && (
                                <Link href={`/admin/articles/${art._id}/publish`}>
                                  <button
                                    className="px-2 py-1 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-300 font-semibold text-[10px] transition-colors flex items-center gap-1"
                                    title="Manage Publication"
                                  >
                                    Live v{art.publishedVersion || art.version}
                                  </button>
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                  <div>
                    Page {page} of {totalPages}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page <= 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ArticlesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-zinc-400">Loading...</div>}>
      <ArticlesContent />
    </Suspense>
  );
}
