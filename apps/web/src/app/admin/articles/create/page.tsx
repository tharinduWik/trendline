'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowLeft,
  AlertCircle,
  Image as ImageIcon,
  ExternalLink,
  X,
  Upload,
  Loader2,
} from 'lucide-react';

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
}

export default function CreateArticlePage() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [heroImageId, setHeroImageId] = useState<string | null>(null);
  const [heroImageAsset, setHeroImageAsset] = useState<any>(null);

  // Media Picker Modal & Direct PC Upload State
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaPickerItems, setMediaPickerItems] = useState<any[]>([]);
  const [loadingMediaPicker, setLoadingMediaPicker] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/editorial/categories')
      .then(res => res.json())
      .then(res => {
        if (res.data) {
          setCategories(res.data);
          if (res.data.length > 0) {
            setCategoryId(res.data[0]._id);
          }
        }
        setLoadingCategories(false);
      })
      .catch(() => {
        setError('Failed to load categories');
        setLoadingCategories(false);
      });
  }, []);

  const openMediaPicker = async () => {
    setShowMediaPicker(true);
    setLoadingMediaPicker(true);
    try {
      const res = await fetch('/api/v1/media?limit=40');
      const data = await res.json();
      if (data.data) {
        setMediaPickerItems(data.data);
      }
    } catch (e) {
      console.error('Failed to load media assets', e);
    } finally {
      setLoadingMediaPicker(false);
    }
  };

  const handleSelectFeaturedMedia = (asset: any) => {
    setHeroImageId(asset._id);
    setHeroImageAsset(asset);
    setShowMediaPicker(false);
  };

  const handleDirectImageUpload = async (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Unsupported image format. Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image is larger than 10 MB. Please choose a smaller image.');
      return;
    }

    setUploadingImage(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('altText', title.trim() || file.name.replace(/\.[^/.]+$/, ''));
      formData.append('licenseType', 'editorial-use-only');
      formData.append('attribution', 'Editorial / Press');
      formData.append('autoVerify', 'true');

      const res = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to upload image');
      }

      setHeroImageId(data.data._id);
      setHeroImageAsset(data.data);
    } catch (err: any) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      setIsDraggingOver(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !categoryId) {
      setError('Title, Summary, and Category are required.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/editorial/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          summary: summary.trim(),
          categoryId,
          isPremium,
          isFeatured,
          heroImageId: heroImageId || undefined,
          bodyJson: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Start writing your news story here...' }],
              },
            ],
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to create article');
      }

      router.push(`/admin/articles/${data.data._id}/edit`);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <Link
                  href="/admin/articles"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Articles
                </Link>
                <h1 className="text-2xl font-bold font-serif tracking-tight text-white">
                  Create New Article
                </h1>
                <p className="text-xs text-zinc-400">
                  Manual Newsroom Article Draft (Zero AI / Direct Human Authoring)
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-6 bg-zinc-900 border border-zinc-800 rounded-xl p-6"
            >
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Headline <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Zendaya and Tom Holland Announce Historic Film Collaboration"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors"
                  required
                />
              </div>

              {/* Subtitle */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Subtitle / Deck</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={e => setSubtitle(e.target.value)}
                  placeholder="Optional explanatory sub-deck providing context"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors"
                />
              </div>

              {/* Summary */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Summary / Excerpt <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={summary}
                  onChange={e => setSummary(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Brief editorial summary used in search snippets and feeds (10 - 500 characters)"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors resize-none"
                  required
                />
                <div className="text-right text-[10px] text-zinc-500">{summary.length}/500</div>
              </div>

              {/* Featured Cover Image Section (Direct Drag & Drop from PC) */}
              <div
                onDragOver={e => {
                  e.preventDefault();
                  setIsDraggingOver(true);
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={e => {
                  e.preventDefault();
                  setIsDraggingOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    handleDirectImageUpload(file);
                  }
                }}
                className={`space-y-2 border rounded-lg p-4 transition-colors ${
                  isDraggingOver ? 'border-rose-500 bg-rose-950/20' : 'border-zinc-800 bg-zinc-950/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleDirectImageUpload(file);
                    }
                    e.target.value = '';
                  }}
                />

                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-rose-500" />
                    Cover Image (Optional at Creation)
                  </label>
                  {heroImageAsset && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroImageId(null);
                        setHeroImageAsset(null);
                      }}
                      className="text-[10px] text-rose-400 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {uploadingImage ? (
                  <div className="border border-dashed border-rose-500/60 rounded-lg p-6 text-center bg-zinc-900/60 space-y-2">
                    <Loader2 className="w-6 h-6 text-rose-500 animate-spin mx-auto" />
                    <span className="text-xs text-zinc-200 block">Uploading image from PC...</span>
                  </div>
                ) : heroImageAsset ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="aspect-video w-full bg-black rounded overflow-hidden relative border border-zinc-800">
                      <img
                        src={heroImageAsset.publicUrl || heroImageAsset.blurDataUrl}
                        alt={heroImageAsset.altText || title}
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: `${(heroImageAsset.focalPoint?.x ?? 0.5) * 100}% ${(heroImageAsset.focalPoint?.y ?? 0.5) * 100}%`,
                        }}
                      />
                      <div className="absolute top-2 right-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/75 text-emerald-300 border border-emerald-500/30">
                          Ready to Publish
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <p className="truncate max-w-sm">
                        {heroImageAsset.caption || heroImageAsset.altText || 'Cover photo'}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs h-6"
                        >
                          Replace from PC
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={openMediaPicker}
                          className="text-xs h-6"
                        >
                          Library
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors space-y-2 ${
                      isDraggingOver
                        ? 'border-rose-500 bg-rose-950/30'
                        : 'border-zinc-800 hover:border-rose-500/60 bg-zinc-900/60 hover:bg-zinc-900'
                    }`}
                  >
                    <Upload className="w-6 h-6 text-zinc-500 mx-auto" />
                    <span className="text-xs text-zinc-200 block font-medium">
                      Drag &amp; drop an image from your PC here, or click to browse
                    </span>
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={e => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="text-xs h-7"
                      >
                        Choose from PC
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={e => {
                          e.stopPropagation();
                          openMediaPicker();
                        }}
                        className="text-xs h-7"
                      >
                        Media Library
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Primary Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={categoryId}
                    onChange={e => setCategoryId(e.target.value)}
                    disabled={loadingCategories}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-rose-500 transition-colors"
                  >
                    {categories.map(cat => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Classification */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Access Classification
                  </label>
                  <div className="flex items-center gap-4 pt-2">
                    <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPremium}
                        onChange={e => setIsPremium(e.target.checked)}
                        className="rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-0"
                      />
                      <span>Trendline Plus Premium</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFeatured}
                        onChange={e => setIsFeatured(e.target.checked)}
                        className="rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-0"
                      />
                      <span>Featured Headline</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
                <Link href="/admin/articles">
                  <Button variant="ghost" type="button">
                    Cancel
                  </Button>
                </Link>
                <Button variant="crimson" type="submit" disabled={submitting || loadingCategories}>
                  {submitting ? 'Creating Draft...' : 'Create & Open Editor'}
                </Button>
              </div>
            </form>
          </div>

          {/* Media Picker Modal */}
          {showMediaPicker && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div>
                    <h3 className="text-base font-serif font-bold text-white flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-rose-500" />
                      Select Media Asset
                    </h3>
                    <p className="text-xs text-zinc-400 font-mono">
                      Choose an authorized photograph from the Media Library
                    </p>
                  </div>
                  <button
                    onClick={() => setShowMediaPicker(false)}
                    className="text-zinc-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {loadingMediaPicker ? (
                    <div className="h-48 flex items-center justify-center text-xs text-zinc-500">
                      Loading media library...
                    </div>
                  ) : mediaPickerItems.length === 0 ? (
                    <div className="h-48 flex flex-col items-center justify-center text-xs text-zinc-500 space-y-2">
                      <p>No media assets available.</p>
                      <Link
                        href="/admin/media"
                        target="_blank"
                        className="text-rose-400 hover:underline flex items-center gap-1"
                      >
                        Upload to Media Library <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {mediaPickerItems.map(item => (
                        <div
                          key={item._id}
                          onClick={() => handleSelectFeaturedMedia(item)}
                          className="group border border-zinc-800 hover:border-rose-500 rounded-lg overflow-hidden bg-zinc-950 cursor-pointer transition-all flex flex-col"
                        >
                          <div className="aspect-video bg-black relative overflow-hidden">
                            <img
                              src={item.publicUrl || item.blurDataUrl}
                              alt={item.altText}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute top-1 right-1">
                              <Badge
                                variant={
                                  item.rightsVerificationStatus === 'verified'
                                    ? 'success'
                                    : 'warning'
                                }
                                size="sm"
                              >
                                {item.rightsVerificationStatus}
                              </Badge>
                            </div>
                          </div>
                          <div className="p-2 space-y-0.5">
                            <p className="text-[11px] font-medium text-zinc-200 truncate">
                              {item.altText || 'Untitled Media'}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-mono truncate">
                              {item.attribution}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
                  <Link
                    href="/admin/media"
                    target="_blank"
                    className="text-rose-400 hover:underline flex items-center gap-1"
                  >
                    Open Full Media Library <ExternalLink className="w-3 h-3" />
                  </Link>
                  <Button variant="secondary" size="sm" onClick={() => setShowMediaPicker(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

