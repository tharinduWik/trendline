'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/lib/auth-client';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  ShieldAlert,
  ExternalLink,
  History,
  MessageSquare,
} from 'lucide-react';

interface ReviewChecklist {
  factualAccuracy: boolean;
  sourceCredibility: boolean;
  headlineAccuracy: boolean;
  grammarReadability: boolean;
  originality: boolean;
  editorialTone: boolean;
  sensitiveClaimsConfirmed: boolean;
  copyrightClearance: boolean;
  defamationPrivacyChecked: boolean;
  seoReadiness: boolean;
  sourcesVerified: boolean;
  rightsClearedMedia: boolean;
}

const CHECKLIST_ITEMS: Array<{ key: keyof ReviewChecklist; label: string; desc: string }> = [
  {
    key: 'factualAccuracy',
    label: 'Factual Accuracy',
    desc: 'All dates, names, locations, and statements are cross-verified.',
  },
  {
    key: 'sourceCredibility',
    label: 'Source Credibility',
    desc: 'Cited primary sources are authoritative entertainment industry outlets.',
  },
  {
    key: 'headlineAccuracy',
    label: 'Headline Accuracy',
    desc: 'Headline accurately reflects article content without misleading clickbait.',
  },
  {
    key: 'grammarReadability',
    label: 'Grammar & Readability',
    desc: 'Copy conforms to AP Style, correct grammar, spelling, and paragraph cadence.',
  },
  {
    key: 'originality',
    label: 'Originality & Framing',
    desc: 'Article presents original analytical framing and proper attribution.',
  },
  {
    key: 'editorialTone',
    label: 'Editorial Tone',
    desc: 'Tone aligns with Trendline standards: punchy, modern, objective, and entertaining.',
  },
  {
    key: 'sensitiveClaimsConfirmed',
    label: 'Sensitive Claims Corroboration',
    desc: 'Allegations or unconfirmed rumors are explicitly attributed or qualified.',
  },
  {
    key: 'copyrightClearance',
    label: 'Copyright & Fair Use',
    desc: 'Quotes and references fall within fair use guidelines.',
  },
  {
    key: 'defamationPrivacyChecked',
    label: 'Defamation & Privacy Check',
    desc: 'Content complies with US defamation and privacy legal standards.',
  },
  {
    key: 'seoReadiness',
    label: 'SEO & Metadata Complete',
    desc: 'Meta title, description, and canonical slug meet editorial recommendations.',
  },
  {
    key: 'sourcesVerified',
    label: 'HTTPS Source Citations',
    desc: 'All source reference links are live, accessible, and use secure HTTPS.',
  },
  {
    key: 'rightsClearedMedia',
    label: 'Rights-Cleared Media (Phase 05)',
    desc: 'Placeholder acknowledge: Media verification workflow will be enforced in Phase 05.',
  },
];

export default function EditorialReviewPage() {
  const params = useParams();
  const articleId = params?.id as string;
  const { data: session } = useSession();

  const userRole = (session?.user as any)?.role || 'reader';
  const userId = session?.user?.id;

  const [article, setArticle] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review Form
  const [checklist, setChecklist] = useState<ReviewChecklist>({
    factualAccuracy: false,
    sourceCredibility: false,
    headlineAccuracy: false,
    grammarReadability: false,
    originality: false,
    editorialTone: false,
    sensitiveClaimsConfirmed: false,
    copyrightClearance: false,
    defamationPrivacyChecked: false,
    seoReadiness: false,
    sourcesVerified: false,
    rightsClearedMedia: false,
  });

  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [artRes, revRes] = await Promise.all([
        fetch(`/api/v1/editorial/articles/${articleId}`).then(r => r.json()),
        fetch(`/api/v1/editorial/articles/${articleId}/reviews`).then(r => r.json()),
      ]);

      if (artRes.error) throw new Error(artRes.error.message);

      setArticle(artRes.data);
      if (revRes.data) setReviews(revRes.data);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load article review data');
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleChecklist = (key: keyof ReviewChecklist) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRequestChanges = async () => {
    if (!notes.trim()) {
      alert('Reviewer notes are mandatory when requesting changes.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/review/request-changes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notes.trim(), checklist }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to request changes');

      setActionSuccess('Changes requested successfully. Article returned to writer.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!window.confirm('Approve this exact revision for publication readiness?')) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/review/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: notes.trim() || 'Approved by editorial desk',
          checklist,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to approve article');

      setActionSuccess(
        'Article revision approved! The approved revision snapshot is permanently secured.',
      );
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center text-xs">
        Loading reviewer workspace...
      </div>
    );
  }

  const isAuthor = article?.authorId === userId;
  const cannotReviewDueToSeparation = isAuthor && userRole !== 'super_admin';

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
          {/* Header */}
          <header className="h-14 border-b border-zinc-800 bg-zinc-900 px-6 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-4">
              <Link
                href="/admin/articles"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Articles
              </Link>
              <span className="w-px h-4 bg-zinc-700" />
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-200 truncate max-w-md">
                  Reviewing: {article?.title}
                </span>
                <Badge
                  variant={
                    article?.status === 'APPROVED'
                      ? 'success'
                      : article?.status === 'PENDING_REVIEW'
                        ? 'warning'
                        : article?.status === 'CHANGES_REQUIRED'
                          ? 'crimson'
                          : 'outline'
                  }
                >
                  {article?.status?.replace('_', ' ')}
                </Badge>
                <span className="text-[10px] font-mono text-zinc-500">v{article?.version}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`/admin/articles/${articleId}/preview`} target="_blank">
                <Button variant="ghost" size="sm">
                  Full Preview
                </Button>
              </Link>
              <Link href={`/admin/articles/${articleId}/edit`}>
                <Button variant="secondary" size="sm">
                  Open in Editor
                </Button>
              </Link>
            </div>
          </header>

          {/* Feedback Banners */}
          {error && (
            <div className="bg-rose-950/80 border-b border-rose-800 px-6 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {actionSuccess && (
            <div className="bg-emerald-950/80 border-b border-emerald-800 px-6 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {cannotReviewDueToSeparation && (
            <div className="bg-amber-950/80 border-b border-amber-800 px-6 py-2.5 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Editorial Separation of Duties:</strong> You are the author of this article.
                Another editor or administrator must perform the review and approval.
              </span>
            </div>
          )}

          {/* Workspace Layout: Left Content Preview, Right Review Panel */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left: Article Content to Review */}
            <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
              <div className="max-w-3xl mx-auto space-y-6">
                {/* Meta details */}
                <div className="border-b border-zinc-800 pb-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                    <span className="text-rose-500 font-bold uppercase">
                      {article?.categoryId?.name || 'Category'}
                    </span>
                    <span>•</span>
                    <span>By {article?.author?.name || 'Staff Writer'}</span>
                    <span>•</span>
                    <span>Revision #{article?.version}</span>
                    <span>•</span>
                    <span>~{article?.readTimeMinutes || 1} min read</span>
                  </div>
                  <h1 className="text-2xl lg:text-3xl font-serif font-bold text-white leading-tight">
                    {article?.title}
                  </h1>
                  {article?.subtitle && (
                    <p className="text-base text-zinc-300 font-sans">{article?.subtitle}</p>
                  )}
                  <p className="text-xs text-zinc-400 italic bg-zinc-900/60 p-3 rounded-lg border border-zinc-800/80">
                    <strong>Summary:</strong> {article?.summary}
                  </p>
                </div>

                {/* Article Body Render */}
                <div className="prose prose-invert max-w-none font-serif text-zinc-200 leading-relaxed text-base space-y-4">
                  {article?.bodyHtml ? (
                    <div dangerouslySetInnerHTML={{ __html: article.bodyHtml }} />
                  ) : (
                    <p className="text-zinc-500 italic">No article body content entered.</p>
                  )}
                </div>

                {/* Sources List */}
                <div className="border-t border-zinc-800 pt-6 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
                    Source Citations ({article?.sources?.length || 0})
                  </h3>
                  {article?.sources?.length === 0 ? (
                    <p className="text-xs text-amber-400">⚠️ No sources cited for this article.</p>
                  ) : (
                    <div className="space-y-2">
                      {article?.sources?.map((s: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">{s.title}</span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-800 font-mono text-[10px] text-zinc-400">
                              {s.publisher}
                            </span>
                          </div>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-500 hover:text-rose-400 flex items-center gap-1 truncate"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {s.url}
                          </a>
                          {s.notes && <p className="text-[11px] text-zinc-400">{s.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Prior Reviews History */}
                {reviews.length > 0 && (
                  <div className="border-t border-zinc-800 pt-6 space-y-3">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-2">
                      <History className="w-3.5 h-3.5" />
                      Prior Review Decisions ({reviews.length})
                    </h3>
                    <div className="space-y-3">
                      {reviews.map(rev => (
                        <div
                          key={rev._id}
                          className="p-3.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant={rev.decision === 'approved' ? 'success' : 'crimson'}>
                                {rev.decision?.replace('_', ' ')}
                              </Badge>
                              <span className="font-mono text-[10px] text-zinc-400">
                                on Revision v{rev.reviewedVersion}
                              </span>
                            </div>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-zinc-300">{rev.notes}</p>
                          <div className="text-[10px] text-zinc-500 font-mono">
                            Reviewed by: {rev.reviewer?.name || 'Editor'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Review Quality Checklist & Decision Controls */}
            <aside className="w-96 border-l border-zinc-800 bg-zinc-900 p-6 overflow-y-auto space-y-6 shrink-0">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-rose-500" />
                  Editorial Review Checklist
                </h2>
                <p className="text-xs text-zinc-400">
                  Audit all quality dimensions before rendering an approval decision.
                </p>
              </div>

              {/* 12 Checklist Items */}
              <div className="space-y-2.5">
                {CHECKLIST_ITEMS.map(item => {
                  const checked = checklist[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-zinc-950 border-rose-900/60 text-white'
                          : 'bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChecklist(item.key)}
                        disabled={cannotReviewDueToSeparation}
                        className="mt-0.5 rounded border-zinc-700 bg-zinc-900 text-rose-600 focus:ring-0"
                      />
                      <div className="space-y-0.5 text-xs">
                        <div className="font-semibold">{item.label}</div>
                        <div className="text-[11px] text-zinc-500 leading-tight">{item.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Reviewer Notes */}
              <div className="space-y-1.5 pt-3 border-t border-zinc-800">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Reviewer Notes & Feedback
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  disabled={cannotReviewDueToSeparation}
                  rows={4}
                  placeholder="Provide detailed feedback or requirements for requested changes (mandatory if requesting changes)..."
                  className="w-full p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-zinc-800 space-y-2">
                <Button
                  variant="crimson"
                  className="w-full"
                  onClick={handleApprove}
                  disabled={submitting || cannotReviewDueToSeparation}
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Approve Revision v{article?.version}
                </Button>

                <Button
                  variant="secondary"
                  className="w-full text-rose-400 hover:text-rose-300 border-rose-900/40 hover:bg-rose-950/40"
                  onClick={handleRequestChanges}
                  disabled={submitting || cannotReviewDueToSeparation}
                >
                  <AlertTriangle className="w-4 h-4 mr-1.5" />
                  Request Changes
                </Button>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
