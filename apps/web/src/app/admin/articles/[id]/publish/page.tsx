'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSession } from '@/lib/auth-client';
import {
  ArrowLeft,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Eye,
  History,
  ExternalLink,
} from 'lucide-react';

interface PublicationChecklistResult {
  eligible: boolean;
  articleId: string;
  version: number;
  passedChecks: string[];
  blockingIssues: string[];
  warnings: string[];
  article?: any;
}

interface PublicationHistoryItem {
  _id: string;
  targetVersion: number;
  operationType: string;
  status: string;
  actorId: string;
  error?: string;
  stagedAssets?: any[];
  createdAt: string;
  completedAt?: string;
}

export default function ArticlePublishPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const articleId = resolvedParams.id;

  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || 'reader';
  const isPublisher = ['editor', 'admin', 'super_admin'].includes(userRole);

  const [readiness, setReadiness] = useState<PublicationChecklistResult | null>(null);
  const [history, setHistory] = useState<PublicationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [readinessRes, historyRes] = await Promise.all([
        fetch(`/api/v1/editorial/publishing/articles/${articleId}/readiness`).then(r => r.json()),
        fetch(`/api/v1/editorial/publishing/articles/${articleId}/history`).then(r => r.json()),
      ]);

      if (readinessRes.data) setReadiness(readinessRes.data);
      if (historyRes.data) setHistory(historyRes.data);
    } catch (err: any) {
      setActionError(err.message || 'Failed to load publication status.');
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Publish Article
  const handlePublish = async () => {
    if (!readiness?.eligible) {
      alert('Publication is blocked by mandatory editorial requirements.');
      return;
    }

    if (
      !window.confirm(
        'Publish this approved article to the public website? All media assets will be promoted to public storage.',
      )
    ) {
      return;
    }

    setPublishing(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/v1/editorial/publishing/articles/${articleId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `pub_${articleId}_v${readiness.version}_${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Publication failed.');

      setActionSuccess(
        `Article published successfully! Immutable public snapshot created for v${readiness.version}.`,
      );
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  // Unpublish Article
  const handleUnpublish = async () => {
    const reason = window.prompt('Enter reason for unpublishing this article:');
    if (!reason || !reason.trim()) return;

    setUnpublishing(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/v1/editorial/publishing/articles/${articleId}/unpublish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Unpublication failed.');

      setActionSuccess('Article unpublished successfully. Removed from public read endpoints.');
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setUnpublishing(false);
    }
  };

  const article = readiness?.article;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center text-xs">
        Loading publication readiness...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex flex-col overflow-y-auto bg-zinc-950 p-6 lg:p-8">
          {/* Top Header */}
          <div className="max-w-5xl mx-auto w-full space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-4">
                <Link
                  href="/admin/articles"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Articles
                </Link>
                <span className="text-zinc-600">/</span>
                <span className="text-xs text-zinc-400 font-mono">Publication Desk</span>
              </div>

              <div className="flex items-center gap-2">
                <Link href={`/admin/articles/${articleId}/edit`}>
                  <Button variant="ghost" size="sm">
                    Back to Editor
                  </Button>
                </Link>
                <Link href={`/admin/articles/${articleId}/preview`} target="_blank">
                  <Button variant="secondary" size="sm">
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Preview
                  </Button>
                </Link>
              </div>
            </div>

            {/* Action Feedback Banners */}
            {actionError && (
              <div className="bg-rose-950/80 border border-rose-800 p-3 rounded-lg text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}
            {actionSuccess && (
              <div className="bg-emerald-950/80 border border-emerald-800 p-3 rounded-lg text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {/* Article Overview Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        article?.status === 'PUBLISHED'
                          ? 'success'
                          : article?.status === 'APPROVED'
                            ? 'default'
                            : 'warning'
                      }
                    >
                      {article?.status}
                    </Badge>
                    <span className="text-xs font-mono text-zinc-400">
                      Working v{article?.version} • Approved v{article?.approvedVersion || '—'}
                    </span>
                    {article?.isPremium && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        PREMIUM PAYWALL
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
                    {article?.title}
                  </h2>
                  <p className="text-xs text-zinc-400 font-sans">
                    {article?.subtitle || article?.summary}
                  </p>
                </div>

                {/* Primary Publish Action */}
                <div className="shrink-0 flex items-center gap-2">
                  {article?.status === 'PUBLISHED' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUnpublish}
                      disabled={unpublishing || !isPublisher}
                      className="border-zinc-700 text-zinc-300 hover:text-white"
                    >
                      <XCircle className="w-4 h-4 mr-1.5 text-rose-400" />
                      {unpublishing ? 'Unpublishing...' : 'Unpublish Article'}
                    </Button>
                  ) : (
                    <Button
                      variant="crimson"
                      size="md"
                      onClick={handlePublish}
                      disabled={publishing || !readiness?.eligible || !isPublisher}
                    >
                      <Globe className="w-4 h-4 mr-1.5" />
                      {publishing ? 'Promoting Assets...' : 'Publish to Live Site'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Public URL Link if Published */}
              {article?.status === 'PUBLISHED' && (
                <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Live Public Snapshot v
                    {article.publishedVersion}
                  </span>
                  <a
                    href={`/api/v1/articles/${article.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline hover:text-emerald-300 flex items-center gap-1"
                  >
                    View Public API Snapshot <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {/* Two-Column Grid: Left Checklist, Right Media & Metadata */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Publication Readiness Engine */}
              <div className="lg:col-span-2 space-y-6">
                {/* Blocking Issues Alert Box (if any) */}
                {readiness?.blockingIssues && readiness.blockingIssues.length > 0 && (
                  <div className="bg-rose-950/60 border border-rose-800/80 rounded-lg p-5 space-y-3">
                    <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      Publication Blocked ({readiness.blockingIssues.length} issues)
                    </h3>
                    <ul className="space-y-1.5 text-xs text-rose-200">
                      {readiness.blockingIssues.map((issue, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Passed Checks Checklist */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Publication Readiness Checklist
                  </h3>

                  <div className="space-y-2 text-xs">
                    {readiness?.passedChecks.map((check, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-zinc-300 py-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{check}</span>
                      </div>
                    ))}
                  </div>

                  {readiness?.warnings && readiness.warnings.length > 0 && (
                    <div className="pt-3 border-t border-zinc-800 space-y-2">
                      <h4 className="text-[11px] font-mono uppercase text-amber-400 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" /> Non-Blocking Warnings
                      </h4>
                      <ul className="space-y-1 text-xs text-zinc-400">
                        {readiness.warnings.map((w, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-500">•</span>
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Publication Operations History Stream */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <History className="w-4 h-4 text-zinc-400" />
                    Publication Audit History
                  </h3>

                  {history.length === 0 ? (
                    <p className="text-xs text-zinc-500 font-mono">
                      No previous publication operations recorded.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {history.map(item => (
                        <div
                          key={item._id}
                          className="bg-zinc-950 p-3 rounded border border-zinc-800 flex items-center justify-between text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 font-mono">
                              <span className="uppercase font-bold text-white">
                                {item.operationType}
                              </span>
                              <span className="text-zinc-500">v{item.targetVersion}</span>
                              <Badge
                                variant={item.status === 'completed' ? 'success' : 'crimson'}
                                size="sm"
                              >
                                {item.status}
                              </Badge>
                            </div>
                            <p className="text-zinc-400 text-[11px]">
                              {item.error ||
                                `${item.stagedAssets?.length || 0} assets promoted to public storage`}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono text-zinc-500">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Featured Image & Legal Attribution Snapshot */}
              <div className="space-y-6">
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-5 space-y-4">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
                    Featured Image Snapshot
                  </h3>

                  {article?.heroImageId ? (
                    <div className="space-y-3">
                      <div className="aspect-video bg-black rounded overflow-hidden relative border border-zinc-800">
                        <img
                          src={article.heroImageId.publicUrl || article.heroImageId.blurDataUrl}
                          alt={article.heroImageId.altText}
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `${(article.heroImageId.focalPoint?.x ?? 0.5) * 100}% ${(article.heroImageId.focalPoint?.y ?? 0.5) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="space-y-1.5 text-xs font-mono">
                        <div className="flex justify-between text-zinc-400">
                          <span>Rights Status:</span>
                          <span
                            className={
                              article.heroImageId.rightsVerificationStatus === 'verified'
                                ? 'text-emerald-400 font-bold'
                                : 'text-rose-400 font-bold'
                            }
                          >
                            {article.heroImageId.rightsVerificationStatus?.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Attribution:</span>
                          <span className="text-white">{article.heroImageId.attribution}</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>License:</span>
                          <span className="text-zinc-300">{article.heroImageId.licenseType}</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Alt Text:</span>
                          <span className="text-zinc-300 truncate max-w-[180px]">
                            {article.heroImageId.altText}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 border border-dashed border-rose-800/80 rounded bg-rose-950/20 text-center space-y-2">
                      <p className="text-xs text-rose-300 font-medium">
                        No featured image attached.
                      </p>
                      <Link href={`/admin/articles/${articleId}/edit`}>
                        <Button variant="outline" size="sm">
                          Select in Editor
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>

                {/* SEO Snippet Card */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-5 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
                    SERP Preview
                  </h3>
                  <div className="bg-zinc-950 p-3 rounded border border-zinc-800 space-y-1 text-xs font-sans">
                    <span className="text-[10px] text-zinc-500 font-mono block">
                      trendline.news › article › {article?.slug}
                    </span>
                    <h4 className="text-blue-400 font-medium hover:underline cursor-pointer">
                      {article?.seo?.metaTitle || article?.title} | Trendline
                    </h4>
                    <p className="text-zinc-400 text-[11px] line-clamp-2">
                      {article?.seo?.metaDescription || article?.summary}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
