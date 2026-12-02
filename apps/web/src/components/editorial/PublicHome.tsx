'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronUp,
  ChevronDown,
  BookOpen,
  Share2,
  X,
  ArrowRight,
  Clock,
  Newspaper,
  Sparkles,
  Check,
} from 'lucide-react';
import { formatPublishedDate, type HomeData, type PublicArticleCard } from '@/lib/public-api';
import { SiteHeader } from '@/components/editorial/SiteHeader';

export function PublicHome({ data }: { data: HomeData | null }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const restoredFeedRef = useRef(false);
  const pendingRestoreRef = useRef<{
    tab?: 'for-you' | 'latest';
    articleId?: string;
    scrollTop?: number;
  } | null>(null);
  const prefetchedArticlesRef = useRef(new Set<string>());
  const [feedTab, setFeedTab] = useState<'for-you' | 'latest'>('for-you');
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedArticle, setSelectedArticle] = useState<PublicArticleCard | null>(null);
  const [isPreviewClosing, setIsPreviewClosing] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // The two feed modes are intentionally stable: discovery is editorially selected,
  // while Latest remains chronological.
  const feedArticles = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const combined: PublicArticleCard[] = [];
    const source =
      feedTab === 'latest'
        ? data.latest || []
        : [...(data.featured || []), ...(data.editorialSelections || []), ...(data.latest || [])];
    for (const item of source) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [data, feedTab]);

  useEffect(() => {
    if (restoredFeedRef.current || !data) return;
    restoredFeedRef.current = true;
    try {
      const saved = sessionStorage.getItem('trendline:feed-state');
      if (!saved) return;
      const state = JSON.parse(saved) as {
        tab?: 'for-you' | 'latest';
        articleId?: string;
        scrollTop?: number;
      };
      pendingRestoreRef.current = state;
      if (state.tab) setFeedTab(state.tab);
    } catch {
      sessionStorage.removeItem('trendline:feed-state');
    }
  }, [data]);

  useEffect(() => {
    const pending = pendingRestoreRef.current;
    const container = containerRef.current;
    if (!pending || !container || (pending.tab && pending.tab !== feedTab)) return;
    const index = Math.max(
      0,
      feedArticles.findIndex(article => article.id === pending.articleId),
    );
    const restore = () => {
      container.scrollTo({ top: index * container.clientHeight, behavior: 'auto' });
      setActiveIndex(index);
      pendingRestoreRef.current = null;
    };
    const frame = window.requestAnimationFrame(() => window.requestAnimationFrame(restore));
    return () => window.cancelAnimationFrame(frame);
  }, [feedArticles, feedTab]);

  const scrollToSlide = useCallback(
    (index: number) => {
      const container = containerRef.current;
      if (!container) return;
      const clamped = Math.max(0, Math.min(feedArticles.length - 1, index));
      const slideHeight = container.clientHeight;
      container.scrollTo({
        top: clamped * slideHeight,
        behavior: 'smooth',
      });
      setActiveIndex(clamped);
    },
    [feedArticles.length],
  );

  // Track active slide on scroll
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < feedArticles.length) {
      setActiveIndex(idx);
    }
  }, [activeIndex, feedArticles.length]);

  const closePreview = useCallback(() => {
    if (isPreviewClosing) return;
    setIsPreviewClosing(true);
    window.setTimeout(() => {
      setSelectedArticle(null);
      setIsPreviewClosing(false);
    }, 180);
  }, [isPreviewClosing]);

  // Keyboard navigation (ArrowUp / ArrowDown / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedArticle) {
        if (e.key === 'Escape') closePreview();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, closePreview, scrollToSlide, selectedArticle]);

  useEffect(() => {
    if (!data) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return;
    for (const article of feedArticles.slice(activeIndex + 1, activeIndex + 3)) {
      if (prefetchedArticlesRef.current.has(article.id)) continue;
      prefetchedArticlesRef.current.add(article.id);
      router.prefetch(`/articles/${article.slug}`);
      if (article.heroImage?.url) {
        const image = new Image();
        image.src = article.heroImage.url;
      }
    }
  }, [activeIndex, data, feedArticles, router]);

  const handleShare = async (e: React.MouseEvent, article: PublicArticleCard) => {
    e.stopPropagation();
    const url = `${window.location.origin}/articles/${article.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(url);
    setCopiedSlug(article.slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const switchFeed = (nextTab: 'for-you' | 'latest') => {
    if (nextTab === feedTab) return;
    setFeedTab(nextTab);
    setActiveIndex(0);
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const rememberFeedState = () => {
    sessionStorage.setItem(
      'trendline:feed-state',
      JSON.stringify({
        tab: feedTab,
        articleId: feedArticles[activeIndex]?.id,
        scrollTop: containerRef.current?.scrollTop || 0,
      }),
    );
  };

  // Fallback state if API unavailable or empty
  if (!data || feedArticles.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-zinc-900 dark:text-white flex flex-col overflow-x-hidden">
        <SiteHeader categories={data?.categories || []} variant="default" />

        <main className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4">
            <Newspaper className="w-12 h-12 text-rose-500 mx-auto" />
            <h1 className="font-headline text-3xl font-bold">
              {!data ? 'Feed temporarily unavailable' : 'No published stories yet'}
            </h1>
            <p className="text-sm text-zinc-400">
              {!data
                ? 'Could not reach the publishing API. Please check your database connection.'
                : 'Publish your first story in the Newsroom to see it here in the vertical feed.'}
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors"
            >
              Open Newsroom <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative h-[100svh] min-h-[100dvh] w-full overflow-hidden bg-black text-white select-none">
      {/* Unified Minimal Top Bar */}
      <SiteHeader
        categories={data.categories || []}
        variant="feed"
        activeFeedTab={feedTab}
        onFeedTabChange={switchFeed}
        onNavigateAway={rememberFeedState}
      />

      {/* TikTok-Style Vertical Snap-Scroll Feed */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-[100svh] min-h-[100dvh] w-full touch-pan-y overflow-y-scroll snap-y snap-mandatory overscroll-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {feedArticles.map((article, idx) => {
          const heroUrl = article.heroImage?.url;
          const focalX = (article.heroImage?.focalPoint?.x ?? 0.5) * 100;
          const focalY = (article.heroImage?.focalPoint?.y ?? 0.5) * 100;

          return (
            <section
              key={article.id}
              onClick={() => setSelectedArticle(article)}
              className="relative flex h-[100svh] min-h-[100dvh] w-full snap-start snap-always cursor-pointer items-end justify-center overflow-hidden bg-zinc-950 [scroll-snap-stop:always]"
            >
              {/* Centered desktop poster with a blurred version of the same image at either side. */}
              {heroUrl ? (
                <>
                  <img
                    src={heroUrl}
                    alt=""
                    aria-hidden="true"
                    loading={idx <= 1 ? 'eager' : 'lazy'}
                    style={{ objectPosition: `${focalX}% ${focalY}%` }}
                    className="absolute inset-0 hidden h-full w-full scale-110 object-cover opacity-65 blur-3xl md:block"
                  />
                  <div className="absolute inset-0 hidden bg-zinc-950/30 md:block" />
                  <img
                    src={heroUrl}
                    alt={article.heroImage?.altText || article.title}
                    loading={idx <= 1 ? 'eager' : 'lazy'}
                    style={{ objectPosition: `${focalX}% ${focalY}%` }}
                    className={`absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out motion-reduce:transition-none md:left-1/2 md:right-auto md:w-auto md:max-w-[min(100%,calc(100svh*1.78))] md:-translate-x-1/2 md:object-contain ${
                      activeIndex === idx ? 'scale-100' : 'scale-[1.035]'
                    }`}
                  />
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/40" />
              )}

              {/* Cinema Gradient Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/50" />

              {/* Story Content Overlay + Right Action Rail */}
              <div
                className={`feed-story-content relative z-10 mx-auto flex w-full max-w-5xl items-end justify-between gap-4 px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] transition-all duration-300 ease-out motion-reduce:transition-none sm:px-8 sm:pb-12 ${activeIndex === idx ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-80'}`}
              >
                {/* Bottom-Left Story Hook */}
                <div className="max-w-2xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-rose-600 text-[11px] font-bold uppercase tracking-wider text-white shadow">
                      {article.category?.name || 'Trending'}
                    </span>
                    {article.isPremium && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/90 text-black text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Plus
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-zinc-300 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
                      {idx + 1} / {feedArticles.length}
                    </span>
                  </div>

                  <h1 className="feed-story-title font-headline text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.1] text-white drop-shadow-md">
                    {article.title}
                  </h1>

                  <p className="feed-story-summary text-sm sm:text-base text-zinc-200 line-clamp-2 leading-relaxed drop-shadow">
                    {article.excerpt || article.summary}
                  </p>

                  <div className="feed-story-meta flex flex-wrap items-center gap-3 text-xs text-zinc-300 pt-1">
                    <span className="font-semibold text-white">
                      {article.author?.name || 'Trendline Desk'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {article.readTimeMinutes} min read
                    </span>
                    <span className="hidden sm:inline text-zinc-400">
                      • Tap anywhere for details
                    </span>
                  </div>
                </div>

                {/* Right-Side TikTok Action Rail */}
                <div
                  className="feed-action-rail flex flex-col items-center gap-3.5 shrink-0 pb-1"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="flex flex-col items-center gap-1 group"
                    title="Story Details"
                  >
                    <span className="w-11 h-11 rounded-full bg-white/15 hover:bg-rose-600 backdrop-blur-md flex items-center justify-center transition-all shadow-lg">
                      <BookOpen className="w-5 h-5 text-white" />
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-200">Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={e => handleShare(e, article)}
                    className="flex flex-col items-center gap-1 group"
                    title="Share Story"
                  >
                    <span className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md flex items-center justify-center transition-all shadow-lg">
                      {copiedSlug === article.slug ? (
                        <Check className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <Share2 className="w-5 h-5 text-white" />
                      )}
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-200">
                      {copiedSlug === article.slug ? 'Copied' : 'Share'}
                    </span>
                  </button>

                  {/* Quick Snap Up / Down Controls */}
                  <div className="feed-snap-controls flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => scrollToSlide(idx - 1)}
                      disabled={idx === 0}
                      aria-label="Previous story"
                      className="w-9 h-9 rounded-full bg-black/50 hover:bg-white/20 disabled:opacity-30 backdrop-blur-md border border-white/15 flex items-center justify-center transition-colors"
                    >
                      <ChevronUp className="w-4 h-4 text-white" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(idx + 1)}
                      disabled={idx === feedArticles.length - 1}
                      aria-label="Next story"
                      className="w-9 h-9 rounded-full bg-black/50 hover:bg-white/20 disabled:opacity-30 backdrop-blur-md border border-white/15 flex items-center justify-center transition-colors"
                    >
                      <ChevronDown className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Clean Story Detail Popup with "Read More" Button */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closePreview}
        >
          <div
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-preview-title"
            className={`feed-preview-panel ${isPreviewClosing ? 'feed-preview-panel--closing' : ''} flex h-[min(46rem,calc(100dvh-1rem))] max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-zinc-800 bg-zinc-950 shadow-2xl sm:rounded-2xl`}
          >
            {/* Bounded media panel: it never competes with the independently scrollable story details. */}
            {selectedArticle.heroImage?.url && (
              <div className="relative h-[clamp(12rem,34vh,22rem)] shrink-0 overflow-hidden bg-zinc-900">
                <img
                  src={selectedArticle.heroImage.url}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                />
                <div className="absolute inset-0 bg-black/25" />
                <img
                  key={selectedArticle.id}
                  src={selectedArticle.heroImage.url}
                  alt={selectedArticle.heroImage.altText || selectedArticle.title}
                  className="relative z-10 h-full w-full object-contain"
                />
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation();
                    closePreview();
                  }}
                  aria-label="Close details"
                  className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white shadow-lg transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Details Content */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold uppercase tracking-wider text-[10px]">
                    {selectedArticle.category?.name || 'Entertainment'}
                  </span>
                  <span className="text-zinc-400">
                    {formatPublishedDate(selectedArticle.publishedAt)}
                  </span>
                  <span className="text-zinc-500">•</span>
                  <span className="text-zinc-400">{selectedArticle.readTimeMinutes} min read</span>
                </div>

                {!selectedArticle.heroImage?.url && (
                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Close details"
                    className="text-zinc-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <h2
                id="story-preview-title"
                className="font-headline text-2xl font-bold text-white leading-snug"
              >
                {selectedArticle.title}
              </h2>

              {selectedArticle.subtitle && (
                <p className="text-sm font-medium text-zinc-300 leading-snug">
                  {selectedArticle.subtitle}
                </p>
              )}

              <p className="text-sm text-zinc-400 leading-relaxed">{selectedArticle.summary}</p>

              {selectedArticle.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedArticle.tags.slice(0, 6).map(tag => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="text-xs text-zinc-500 pt-1">
                By{' '}
                <span className="text-zinc-300 font-medium">
                  {selectedArticle.author?.name || 'Trendline Desk'}
                </span>
              </div>
            </div>

            {/* Bottom Read More Bar */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-900/95 p-4 sm:px-6">
              <button
                type="button"
                onClick={closePreview}
                className="px-4 py-2.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Back to Feed
              </button>

              <Link
                href={`/articles/${selectedArticle.slug}`}
                onClick={rememberFeedState}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white transition-colors shadow-lg"
              >
                Read More
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
