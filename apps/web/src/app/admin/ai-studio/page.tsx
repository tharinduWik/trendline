'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  AlertTriangle,
  FilePlus,
  PlusCircle,
  Loader2,
  X,
  Newspaper,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface TopicCandidate {
  id?: string;
  title: string;
  category: string;
  sourceType: string;
  sourceName: string;
  sourceUrl: string;
  snippet: string;
  supportingSources: Array<{ title: string; url: string; publisher: string }>;
  editorialOpportunityScore: number;
  duplicateWarning?: string | null;
  trafficScore: number;
  discoveredAt: string;
}

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      res.status >= 500
        ? `Server error (${res.status}): Please make sure the API server is running.`
        : text || `Request failed (${res.status})`,
    );
  }
}

export default function AiStudioPage() {
  const router = useRouter();

  // Topics state
  const [topics, setTopics] = useState<TopicCandidate[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [lastDiscoveredAt, setLastDiscoveredAt] = useState<Date | null>(null);

  // Selected topic modal state (for "open a topic -> proceed")
  const [activeTopic, setActiveTopic] = useState<TopicCandidate | null>(null);

  // Single-topic generation state
  const [generatingTopicId, setGeneratingTopicId] = useState<string | null>(null);
  const [generationStatusMsg, setGenerationStatusMsg] = useState<string>('');
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Manual custom topic modal
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState('Celebrity News');
  const [manualSource, setManualSource] = useState('');
  const [manualUrl, setManualUrl] = useState('');

  // Discover 10 Topics
  const handleRefreshTopics = useCallback(async (forceMock = false) => {
    setIsDiscovering(true);
    setDiscoveryError(null);

    try {
      const res = await fetch('/api/v1/editorial/ai-studio/topics/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceMock }),
      });

      const json = await parseJsonSafe(res);
      if (!res.ok) throw new Error(json.error?.message || 'Failed to load AI topics');

      setTopics((json.data || []).slice(0, 10));
      setLastDiscoveredAt(new Date());
    } catch (err: unknown) {
      setDiscoveryError(err instanceof Error ? err.message : 'Network error loading topics');
    } finally {
      setIsDiscovering(false);
    }
  }, []);

  // Add Custom Topic to the list
  const handleAddCustomTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    try {
      const res = await fetch('/api/v1/editorial/ai-studio/topics/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: manualTitle.trim(),
          category: manualCategory,
          sourceName: manualSource.trim() || 'Manual Editorial Entry',
          sourceUrl: manualUrl.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to add topic');

      setTopics(prev => [json.data, ...prev].slice(0, 10));
      setShowCustomModal(false);
      setManualTitle('');
      setManualSource('');
      setManualUrl('');
      setActiveTopic(json.data);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to add topic');
    }
  };

  // Proceed with a single topic -> Generate full article -> Open directly in Text Editor
  const handleProceedWithTopic = async (topic: TopicCandidate, useOfflineWriter = false) => {
    const topicKey = topic.id || topic.title;
    setGeneratingTopicId(topicKey);
    setGenerationError(null);
    setGenerationStatusMsg(
      useOfflineWriter
        ? 'Drafting article with Offline Writer...'
        : 'Researching verified sources & writing full article...',
    );

    try {
      let targetTopicId = topic.id;
      if (!targetTopicId) {
        const manualRes = await fetch('/api/v1/editorial/ai-studio/topics/manual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: topic.title,
            category: topic.category,
            sourceName: topic.sourceName,
            sourceUrl: topic.sourceUrl || undefined,
          }),
        });
        const manualJson = await manualRes.json();
        if (!manualRes.ok || !manualJson.data?.id) {
          throw new Error(manualJson.error?.message || 'Failed to register topic');
        }
        targetTopicId = manualJson.data.id;
      }
      if (!targetTopicId) {
        throw new Error('The selected topic could not be registered.');
      }

      const createBatch = (topicId: string) =>
        fetch('/api/v1/editorial/ai-studio/batches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicIds: [topicId],
            provider: useOfflineWriter ? 'mock' : undefined,
          }),
        });

      let batchRes = await createBatch(targetTopicId);
      let batchJson = await parseJsonSafe(batchRes);

      // A discovered topic can expire between rendering and selection. Re-register the same
      // editorial lead once instead of leaving the editor with an opaque database failure.
      if (batchRes.status === 404) {
        setGenerationStatusMsg('Refreshing the selected editorial lead...');
        const refreshRes = await fetch('/api/v1/editorial/ai-studio/topics/manual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: topic.title,
            category: topic.category,
            sourceName: topic.sourceName || 'Manual Editorial Entry',
            sourceUrl: topic.sourceUrl || undefined,
            snippet: topic.snippet || undefined,
          }),
        });
        const refreshJson = await parseJsonSafe(refreshRes);
        if (!refreshRes.ok || !refreshJson.data?.id) {
          throw new Error(
            refreshJson.error?.message || 'The selected topic is no longer available.',
          );
        }
        targetTopicId = refreshJson.data.id;
        if (!targetTopicId) {
          throw new Error('The selected topic could not be refreshed.');
        }
        batchRes = await createBatch(targetTopicId);
        batchJson = await parseJsonSafe(batchRes);
      }

      if (!batchRes.ok || !batchJson.data?.batchId) {
        throw new Error(batchJson.error?.message || 'Failed to start article generation');
      }

      const batchId = batchJson.data.batchId;

      // Process the single article job step
      setGenerationStatusMsg('Writing full article, adding source citations & tags...');
      let isDone = false;
      let completedArticleId: string | null = null;

      while (!isDone) {
        const stepRes = await fetch(`/api/v1/editorial/ai-studio/batches/${batchId}/process-next`, {
          method: 'POST',
        });
        const stepJson = await parseJsonSafe(stepRes);

        if (!stepRes.ok || !stepJson.success) {
          throw new Error(stepJson.error?.message || 'Article generation failed');
        }

        const jobs = stepJson.data.jobs || [];
        const firstJob = jobs[0];

        if (firstJob?.status === 'completed' && firstJob.articleId) {
          completedArticleId = firstJob.articleId;
          isDone = true;
        } else if (
          firstJob?.status === 'failed' ||
          firstJob?.status === 'cancelled' ||
          firstJob?.status === 'rate_limited'
        ) {
          throw new Error(firstJob.errorMessage || 'Failed to generate article');
        } else if (
          stepJson.data.batch.status === 'completed' ||
          stepJson.data.batch.status === 'failed'
        ) {
          isDone = true;
        } else {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      if (!completedArticleId) {
        throw new Error('Article draft was not created. Please try again.');
      }

      setGenerationStatusMsg('Opening article in editor...');
      router.push(`/admin/articles/${completedArticleId}/edit`);
    } catch (err: unknown) {
      setGenerationError(err instanceof Error ? err.message : 'Generation failed');
      setGeneratingTopicId(null);
      setGenerationStatusMsg('');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Simple, Clean Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
              <div>
                <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2.5">
                  <Sparkles className="w-6 h-6 text-rose-500" />
                  AI Article Studio
                </h1>
                <p className="text-sm text-zinc-400 mt-1">
                  Get a fresh set of editorial leads when you are ready, then review one before
                  creating a sourced draft.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  variant="crimson"
                  size="sm"
                  onClick={() => handleRefreshTopics(false)}
                  disabled={isDiscovering || Boolean(generatingTopicId)}
                >
                  <RefreshCw className={`w-4 h-4 mr-1.5 ${isDiscovering ? 'animate-spin' : ''}`} />
                  {isDiscovering ? 'Getting topics...' : 'Get topics'}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomModal(true)}
                  disabled={Boolean(generatingTopicId)}
                >
                  <PlusCircle className="w-4 h-4 mr-1.5" />
                  Custom Topic
                </Button>

                <Link href="/admin/articles/create">
                  <Button variant="secondary" size="sm">
                    <FilePlus className="w-4 h-4 mr-1.5" />
                    Write Manually
                  </Button>
                </Link>
              </div>
            </div>

            {discoveryError && (
              <div className="p-4 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{discoveryError}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRefreshTopics(true)}
                  className="text-xs shrink-0"
                >
                  Load Demo Topics
                </Button>
              </div>
            )}

            {generationError && (
              <div className="p-4 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{generationError}</span>
              </div>
            )}

            {/* 10 Suggested Topics List */}
            {isDiscovering && topics.length === 0 ? (
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-12 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
                <p className="text-sm font-medium text-white">
                  Finding 10 trending US entertainment topics...
                </p>
              </div>
            ) : topics.length === 0 ? (
              <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-12 text-center space-y-4">
                <Newspaper className="w-10 h-10 text-zinc-500 mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white">No Topics Loaded</h2>
                  <p className="text-xs text-zinc-400">
                    Topics are loaded only when requested. Get a fresh set of editorial leads to
                    begin.
                  </p>
                </div>
                <Button variant="crimson" size="sm" onClick={() => handleRefreshTopics(false)}>
                  <RefreshCw className="w-4 h-4 mr-1.5" />
                  Get topics
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                  <span>
                    Showing {topics.length} suggested topics — click any topic to review & proceed
                  </span>
                  {lastDiscoveredAt && (
                    <span className="font-mono text-[11px] text-zinc-500">
                      Updated{' '}
                      {lastDiscoveredAt.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {topics.map((topic, index) => (
                    <div
                      key={topic.id || `${topic.title}-${index}`}
                      onClick={() => setActiveTopic(topic)}
                      className="group p-4 sm:p-5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-rose-500/60 hover:bg-zinc-900/90 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 font-mono text-xs font-bold flex items-center justify-center">
                            {index + 1}
                          </span>
                          <Badge variant="category" size="sm">
                            {topic.category}
                          </Badge>
                          <span className="text-xs text-zinc-500">{topic.sourceName}</span>
                          {topic.duplicateWarning && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/60 text-amber-300">
                              Already covered
                            </span>
                          )}
                        </div>

                        <h2 className="text-base font-bold text-white group-hover:text-rose-400 transition-colors">
                          {topic.title}
                        </h2>

                        {topic.snippet && (
                          <p className="text-xs text-zinc-400 line-clamp-2">{topic.snippet}</p>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={e => {
                            e.stopPropagation();
                            setActiveTopic(topic);
                          }}
                          className="group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600 transition-colors"
                        >
                          Open Topic
                          <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Topic Detail & Proceed Modal */}
      {activeTopic && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-xl w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="category" size="sm">
                    {activeTopic.category}
                  </Badge>
                  <span className="text-xs text-zinc-400">{activeTopic.sourceName}</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-white leading-snug">
                  {activeTopic.title}
                </h3>
              </div>
              <button
                onClick={() => !generatingTopicId && setActiveTopic(null)}
                className="text-zinc-500 hover:text-white p-1"
                disabled={Boolean(generatingTopicId)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeTopic.snippet && (
              <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-950 p-3.5 rounded-lg border border-zinc-800">
                {activeTopic.snippet}
              </p>
            )}

            {/* Supporting Sources */}
            {activeTopic.supportingSources?.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                  Source References to Include
                </span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {activeTopic.supportingSources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 hover:text-rose-400 transition-colors"
                    >
                      <span className="truncate pr-2">
                        <strong className="text-white">{src.publisher}:</strong> {src.title}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {generationError && (
              <div className="p-3.5 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-200 text-xs space-y-2.5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    {generationError.includes('429') ||
                    generationError.includes('quota') ||
                    generationError.includes('RESOURCE_EXHAUSTED')
                      ? 'Gemini API quota exceeded (429). Please check your Google AI Studio billing/rate-limit, or use the Offline Draft Writer below to continue immediately.'
                      : generationError}
                  </span>
                </div>
                {(generationError.includes('429') ||
                  generationError.includes('quota') ||
                  generationError.includes('RESOURCE_EXHAUSTED')) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleProceedWithTopic(activeTopic, true)}
                    className="text-xs"
                  >
                    Write with Offline Draft Writer Instead
                  </Button>
                )}
              </div>
            )}

            {generatingTopicId ? (
              <div className="p-4 rounded-lg bg-rose-950/30 border border-rose-800/60 flex items-center gap-3 text-sm text-rose-200">
                <Loader2 className="w-5 h-5 text-rose-500 animate-spin shrink-0" />
                <span>{generationStatusMsg || 'Writing full article...'}</span>
              </div>
            ) : (
              <div className="pt-3 border-t border-zinc-800 flex items-center justify-end gap-3">
                <Button variant="ghost" size="sm" onClick={() => setActiveTopic(null)}>
                  Cancel
                </Button>
                <Button
                  variant="crimson"
                  size="sm"
                  onClick={() => handleProceedWithTopic(activeTopic)}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  Write Full Article & Open Editor
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom Topic Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-rose-500" />
                Enter Custom Topic for AI Writer
              </h3>
              <button
                onClick={() => setShowCustomModal(false)}
                className="text-zinc-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomTopic} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-300 font-bold mb-1">Topic / News Lead *</label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={e => setManualTitle(e.target.value)}
                  placeholder="e.g. Christopher Nolan Sets Next Sci-Fi Feature Film"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">Category</label>
                <select
                  value={manualCategory}
                  onChange={e => setManualCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="Celebrity News">Celebrity News</option>
                  <option value="Hollywood">Hollywood</option>
                  <option value="Movies">Movies</option>
                  <option value="Television">Television</option>
                  <option value="Music">Music</option>
                  <option value="Style & Culture">Style & Culture</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">Source Name (Optional)</label>
                <input
                  type="text"
                  value={manualSource}
                  onChange={e => setManualSource(e.target.value)}
                  placeholder="e.g. Variety"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">Source URL (Optional)</label>
                <input
                  type="url"
                  value={manualUrl}
                  onChange={e => setManualUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="crimson" size="sm">
                  Add Topic
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
