'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import {
  Monitor,
  Smartphone,
  ArrowLeft,
  Lock,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';

export default function ArticlePreviewPage() {
  const params = useParams();
  const articleId = params?.id as string;

  const [article, setArticle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  const loadPreview = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/preview`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      setArticle(data.data);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load article preview');
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center text-xs">
        Generating authenticated article preview...
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 space-y-4">
        <p className="text-sm text-rose-400">{error || 'Article not found'}</p>
        <Link href={`/admin/articles`}>
          <Button variant="secondary" size="sm">
            Back to Articles
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      {/* Top Preview Control Bar */}
      <header className="h-12 border-b border-zinc-800 bg-zinc-900 px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/articles/${articleId}/edit`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Editor
          </Link>
          <span className="w-px h-4 bg-zinc-700" />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-800 text-rose-300 font-bold">
              PREVIEW MODE
            </span>
            <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline">
              noindex • no-store
            </span>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
          <button
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded transition-colors ${
              viewport === 'desktop' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'
            }`}
            title="Desktop Viewport (100%)"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded transition-colors ${
              viewport === 'mobile' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'
            }`}
            title="Mobile Viewport (390px)"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Preview Container */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-zinc-950">
        <div
          className={`transition-all duration-300 ${
            viewport === 'mobile'
              ? 'w-[390px] min-h-[700px] bg-white text-zinc-950 rounded-2xl shadow-2xl overflow-hidden border-4 border-zinc-800 my-4'
              : 'w-full max-w-3xl bg-white text-zinc-950 rounded-xl shadow-lg p-6 sm:p-10 my-4'
          }`}
        >
          {/* Fictional Preview Notice */}
          <div className="p-2.5 mb-6 rounded-lg bg-zinc-100 border border-zinc-200 text-[11px] text-zinc-600 flex items-center justify-between">
            <span className="font-mono font-semibold uppercase text-rose-600">
              Editorial Sandbox Preview
            </span>
            <span className="text-[10px] text-zinc-500">Zero Public Indexing</span>
          </div>

          <article className={viewport === 'mobile' ? 'p-5 space-y-5' : 'space-y-6'}>
            {/* Header info */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono uppercase text-rose-600 tracking-wider">
                  {article.category?.name || 'Entertainment'}
                </span>
                {article.isPremium && (
                  <span className="px-2 py-0.5 rounded bg-zinc-900 text-white text-[10px] font-mono font-bold flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                    PLUS PREMIUM
                  </span>
                )}
              </div>

              <h1
                className={`font-serif font-bold text-zinc-950 leading-tight tracking-tight ${
                  viewport === 'mobile' ? 'text-2xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                {article.title}
              </h1>

              {article.subtitle && (
                <p className="text-base sm:text-lg text-zinc-600 font-sans leading-snug">
                  {article.subtitle}
                </p>
              )}

              {/* Byline */}
              <div className="flex items-center gap-3 pt-2 pb-4 border-b border-zinc-200 text-xs text-zinc-600">
                <div className="w-8 h-8 rounded-full bg-zinc-200 font-bold flex items-center justify-center text-zinc-700">
                  {article.author?.name?.charAt(0) || 'T'}
                </div>
                <div>
                  <div className="font-semibold text-zinc-900">
                    {article.author?.name || 'Staff Writer'}
                  </div>
                  <div className="text-[11px] text-zinc-500 font-mono">
                    Published ~{article.readTimeMinutes} min read
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Hero Photograph */}
            {(() => {
              const hero =
                article.heroImageId && typeof article.heroImageId === 'object'
                  ? article.heroImageId
                  : article.heroImage;
              const imgUrl = hero?.publicUrl || hero?.url;
              const alt = hero?.altText || article.title;
              const caption = hero?.caption;
              const attribution = hero?.attribution;
              const focalX = (hero?.focalPoint?.x ?? 0.5) * 100;
              const focalY = (hero?.focalPoint?.y ?? 0.5) * 100;

              if (imgUrl) {
                return (
                  <figure className="space-y-2">
                    <div className="aspect-video w-full bg-zinc-100 rounded-lg overflow-hidden relative border border-zinc-200 shadow-sm">
                      <img
                        src={imgUrl}
                        alt={alt}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: `${focalX}% ${focalY}%` }}
                      />
                    </div>
                    {(caption || attribution) && (
                      <figcaption className="text-xs text-zinc-500 font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1">
                        {caption && <span className="italic text-zinc-600">{caption}</span>}
                        {attribution && (
                          <span className="font-mono text-[11px] text-zinc-400 sm:ml-auto">
                            Photo: {attribution}
                          </span>
                        )}
                      </figcaption>
                    )}
                  </figure>
                );
              }

              return (
                <div className="w-full py-8 bg-zinc-50 border border-dashed border-zinc-300 rounded-lg flex flex-col items-center justify-center text-zinc-400 p-4 text-center">
                  <ImageIcon className="w-8 h-8 mb-2 text-zinc-400" />
                  <span className="text-xs font-semibold text-zinc-700">
                    No Cover Photograph Attached
                  </span>
                  <span className="text-[11px] text-zinc-500 max-w-sm mt-1">
                    Editorial policy requires an authorized, rights-cleared photograph before this story can be published.
                  </span>
                </div>
              );
            })()}

            {/* Article Prose Body */}
            <div className="prose prose-zinc max-w-none font-serif text-zinc-800 leading-relaxed text-base sm:text-lg space-y-4">
              {article.bodyHtml ? (
                <div dangerouslySetInnerHTML={{ __html: article.bodyHtml }} />
              ) : (
                <p className="text-zinc-400 italic">No body text provided.</p>
              )}
            </div>

            {/* Tags */}
            {article.tags?.length > 0 && (
              <div className="pt-4 border-t border-zinc-200 flex flex-wrap gap-1.5">
                {article.tags.map((t: string) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700 text-xs font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            {/* Sources & Disclaimers */}
            {article.sources?.length > 0 && (
              <div className="pt-6 border-t border-zinc-200 space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-zinc-700">
                  Citations & Sources
                </h3>
                <ul className="text-xs text-zinc-600 space-y-1">
                  {article.sources.map((src: any, idx: number) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className="font-semibold text-zinc-900">{src.publisher}:</span>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-rose-600 hover:underline flex items-center gap-1 truncate max-w-md"
                      >
                        {src.title}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
