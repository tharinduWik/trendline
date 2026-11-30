'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronUp,
  ChevronDown,
  BookOpen,
  Share2,
  Search,
  X,
  ArrowRight,
  Clock,
  Newspaper,
  Sparkles,
  Check,
  User,
} from 'lucide-react';
import { formatPublishedDate, type HomeData, type PublicArticleCard } from '@/lib/public-api';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function PublicHome({ data }: { data: HomeData | null }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedArticle, setSelectedArticle] = useState<PublicArticleCard | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Combine featured + latest into a deduplicated vertical feed
  const feedArticles = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const combined: PublicArticleCard[] = [];
    for (const item of [...(data.featured || []), ...(data.latest || [])]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [data]);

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

  // Keyboard navigation (ArrowUp / ArrowDown / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedArticle) {
        if (e.key === 'Escape') setSelectedArticle(null);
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
  }, [activeIndex, scrollToSlide, selectedArticle]);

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

  // Fallback state if API unavailable or empty
  if (!data || feedArticles.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-zinc-900 dark:text-white flex flex-col">
        <header className="px-6 py-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-900">
          <BrandLogo variant="compact" size="sm" />
          <div className="flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
            <ThemeToggle />
            <Link href="/search" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Search
            </Link>
            <Link href="/admin" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Newsroom
            </Link>
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-full bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </header>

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
    <div className="relative h-[100dvh] w-full bg-black text-white overflow-hidden select-none">
      {/* Minimalistic Floating Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-30 px-4 sm:px-6 py-3.5 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <BrandLogo variant="compact" size="sm" />
        </div>

        <nav className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="overlay" />
          <Link
            href="/search"
            aria-label="Search stories"
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors"
          >
            <Search className="w-4 h-4" />
          </Link>
          <Link
            href="/admin"
            className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-xs font-semibold text-white transition-colors"
          >
            Newsroom
          </Link>
          <Link
            href="/login"
            aria-label="Account"
            className="p-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white transition-colors"
          >
            <User className="w-4 h-4" />
          </Link>
        </nav>
      </header>

      {/* TikTok-Style Vertical Snap-Scroll Feed */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-[100dvh] w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {feedArticles.map((article, idx) => {
          const heroUrl = article.heroImage?.url;
          const focalX = (article.heroImage?.focalPoint?.x ?? 0.5) * 100;
          const focalY = (article.heroImage?.focalPoint?.y ?? 0.5) * 100;

          return (
            <section
              key={article.id}
              onClick={() => setSelectedArticle(article)}
              className="relative h-[100dvh] w-full snap-start snap-always flex items-end justify-center cursor-pointer overflow-hidden bg-zinc-950"
            >
              {/* Full-Bleed Background Media */}
              {heroUrl ? (
                <img
                  src={heroUrl}
                  alt={article.heroImage?.altText || article.title}
                  loading={idx <= 1 ? 'eager' : 'lazy'}
                  style={{ objectPosition: `${focalX}% ${focalY}%` }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/40" />
              )}

              {/* Cinema Gradient Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/50" />

              {/* Story Content Overlay + Right Action Rail */}
              <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pb-8 sm:pb-12 flex items-end justify-between gap-4">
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

                  <h1 className="font-headline text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.1] text-white drop-shadow-md">
                    {article.title}
                  </h1>

                  <p className="text-sm sm:text-base text-zinc-200 line-clamp-2 leading-relaxed drop-shadow">
                    {article.excerpt || article.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300 pt-1">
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
                  className="flex flex-col items-center gap-3.5 shrink-0 pb-1"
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
                  <div className="flex flex-col gap-2 pt-2">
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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl max-h-[90dvh] flex flex-col"
          >
            {/* Cover Image */}
            {selectedArticle.heroImage?.url && (
              <div className="relative aspect-video w-full bg-black shrink-0">
                <img
                  src={selectedArticle.heroImage.url}
                  alt={selectedArticle.heroImage.altText || selectedArticle.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  aria-label="Close details"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Details Content */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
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
                    onClick={() => setSelectedArticle(null)}
                    aria-label="Close details"
                    className="text-zinc-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <h2 className="font-headline text-2xl font-bold text-white leading-snug">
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
                By <span className="text-zinc-300 font-medium">{selectedArticle.author?.name || 'Trendline Desk'}</span>
              </div>
            </div>

            {/* Bottom Read More Bar */}
            <div className="p-4 sm:px-6 border-t border-zinc-800 bg-zinc-900/80 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-4 py-2.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Back to Feed
              </button>

              <Link
                href={`/articles/${selectedArticle.slug}`}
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
