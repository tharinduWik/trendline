'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ArrowLeft, History, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ArticleRevisionsPage() {
  const params = useParams();
  const router = useRouter();
  const articleId = params?.id as string;

  const [revisions, setRevisions] = useState<any[]>([]);
  const [selectedRevision, setSelectedRevision] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadRevisions = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/revisions`);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      setRevisions(data.data || []);
      if (data.data?.length > 0) {
        setSelectedRevision(data.data[0]);
      }
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load revisions');
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const handleRestore = async (versionNumber: number) => {
    if (
      !window.confirm(
        `Restore revision v${versionNumber}? This will create a new working draft based on v${versionNumber} without modifying history.`,
      )
    ) {
      return;
    }

    setRestoring(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/v1/editorial/articles/${articleId}/revisions/${versionNumber}/restore`,
        { method: 'POST' },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to restore revision');

      setSuccessMessage(`Successfully restored revision v${versionNumber} as new working draft.`);
      setTimeout(() => {
        router.push(`/admin/articles/${articleId}/edit`);
      }, 1500);
    } catch (err: any) {
      setError(err.message);
      setRestoring(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center text-xs">
        Loading revision history...
      </div>
    );
  }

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
                href={`/admin/articles/${articleId}/edit`}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Editor
              </Link>
              <span className="w-px h-4 bg-zinc-700" />
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-rose-500" />
                <span className="text-xs font-semibold text-white">Revision History</span>
                <span className="text-xs text-zinc-400">({revisions.length} total revisions)</span>
              </div>
            </div>
          </header>

          {/* Feedback messages */}
          {error && (
            <div className="bg-rose-950/80 border-b border-rose-800 px-6 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMessage && (
            <div className="bg-emerald-950/80 border-b border-emerald-800 px-6 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Two-Column Layout: Revision List (Left) and Revision Detail (Right) */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left: Revisions Timeline List */}
            <div className="w-80 border-r border-zinc-800 bg-zinc-950 p-4 overflow-y-auto space-y-2 shrink-0">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold px-2 mb-3">
                Saved Revisions
              </h3>
              {revisions.map(rev => {
                const isSelected = selectedRevision?._id === rev._id;
                return (
                  <div
                    key={rev._id}
                    onClick={() => setSelectedRevision(rev)}
                    className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors space-y-1.5 ${
                      isSelected
                        ? 'bg-zinc-900 border-rose-600 text-white'
                        : 'bg-zinc-950 border-zinc-800/80 text-zinc-400 hover:bg-zinc-900/50 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white text-xs">
                        v{rev.versionNumber}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-300">
                        {rev.changeType}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300 line-clamp-1">
                      {rev.changeNote || 'Revision save'}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono pt-1 border-t border-zinc-800/60">
                      <span>{rev.editor?.name || 'Staff Editor'}</span>
                      <span>
                        {new Date(rev.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Selected Revision Inspection & Restore Action */}
            <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-900/30">
              {selectedRevision ? (
                <div className="max-w-3xl mx-auto space-y-6">
                  {/* Revision Top Card */}
                  <div className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-white font-mono">
                          Revision v{selectedRevision.versionNumber}
                        </span>
                        <Badge variant="outline">{selectedRevision.changeType}</Badge>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        Saved on {new Date(selectedRevision.createdAt).toLocaleString()} by{' '}
                        <strong className="text-zinc-200">
                          {selectedRevision.editor?.name || 'Staff Editor'}
                        </strong>
                      </p>
                      {selectedRevision.changeNote && (
                        <p className="text-xs text-zinc-300 mt-2 italic bg-zinc-950 p-2 rounded border border-zinc-800">
                          Note: {selectedRevision.changeNote}
                        </p>
                      )}
                    </div>

                    <Button
                      variant="crimson"
                      size="sm"
                      onClick={() => handleRestore(selectedRevision.versionNumber)}
                      disabled={restoring}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                      {restoring ? 'Restoring...' : 'Restore This Revision'}
                    </Button>
                  </div>

                  {/* Revision Content Snapshot */}
                  <div className="space-y-4 bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                    <div className="border-b border-zinc-800 pb-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                        Headline
                      </span>
                      <h2 className="text-xl font-serif font-bold text-white mt-1">
                        {selectedRevision.title}
                      </h2>
                    </div>

                    {selectedRevision.subtitle && (
                      <div className="border-b border-zinc-800 pb-3">
                        <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                          Subtitle
                        </span>
                        <p className="text-sm text-zinc-300 mt-1">{selectedRevision.subtitle}</p>
                      </div>
                    )}

                    <div className="border-b border-zinc-800 pb-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                        Summary
                      </span>
                      <p className="text-xs text-zinc-400 mt-1">{selectedRevision.summary}</p>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                        Body Content Render
                      </span>
                      <div className="prose prose-invert max-w-none text-sm font-serif text-zinc-300 mt-3 p-4 rounded-lg bg-zinc-950 border border-zinc-800">
                        {selectedRevision.bodyHtml ? (
                          <div dangerouslySetInnerHTML={{ __html: selectedRevision.bodyHtml }} />
                        ) : (
                          <p className="italic text-zinc-500">No body content stored.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-zinc-500">
                  Select a revision from the left to inspect its snapshot.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
