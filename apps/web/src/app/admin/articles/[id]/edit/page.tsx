'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/lib/auth-client';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { TiptapEditor } from '@/components/admin/editor/TiptapEditor';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowLeft,
  Save,
  Send,
  Eye,
  History,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Image as ImageIcon,
  Globe,
  Sparkles,
  Upload,
  Loader2,
} from 'lucide-react';

interface ArticleSource {
  title: string;
  url: string;
  publisher: string;
  publishedAt?: string;
  notes?: string;
}

interface Category {
  _id: string;
  name: string;
  slug: string;
}

interface Celebrity {
  _id: string;
  name: string;
  slug: string;
}

export default function ArticleEditorPage() {
  const params = useParams();
  const articleId = params?.id as string;
  const { data: session } = useSession();

  const userRole = (session?.user as any)?.role || 'reader';
  const isReviewer = ['editor', 'admin', 'super_admin'].includes(userRole);

  // Article State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [article, setArticle] = useState<any>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [summary, setSummary] = useState('');
  const [bodyJson, setBodyJson] = useState<Record<string, any>>({ type: 'doc', content: [] });
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [celebrityIds, setCelebrityIds] = useState<string[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [slug, setSlug] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [sources, setSources] = useState<ArticleSource[]>([]);
  const [heroImageId, setHeroImageId] = useState<string | null>(null);
  const [heroImageAsset, setHeroImageAsset] = useState<any>(null);

  // Media Picker Modal & Direct PC Upload State
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaPickerItems, setMediaPickerItems] = useState<any[]>([]);
  const [loadingMediaPicker, setLoadingMediaPicker] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quick Publish State
  const [publishingNow, setPublishingNow] = useState(false);
  const [publishSuccessSlug, setPublishSuccessSlug] = useState<string | null>(null);

  // Source modal state
  const [newSourceTitle, setNewSourceTitle] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [newSourcePublisher, setNewSourcePublisher] = useState('');
  const [newSourceNotes, setNewSourceNotes] = useState('');
  const [showSourceForm, setShowSourceForm] = useState(false);

  // Taxonomies
  const [categories, setCategories] = useState<Category[]>([]);
  const [celebritiesList, setCelebritiesList] = useState<Celebrity[]>([]);

  // Concurrency & Autosave State
  const [currentVersion, setCurrentVersion] = useState(1);
  const [saveStatus, setSaveStatus] = useState<
    'idle' | 'saving' | 'saved' | 'unsaved' | 'conflict'
  >('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const isInitialLoad = useRef(true);
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load Initial Data
  const loadArticle = useCallback(async () => {
    try {
      const [artRes, catRes, celebRes] = await Promise.all([
        fetch(`/api/v1/editorial/articles/${articleId}`).then(r => r.json()),
        fetch('/api/v1/editorial/categories').then(r => r.json()),
        fetch('/api/v1/editorial/celebrities?limit=100').then(r => r.json()),
      ]);

      if (artRes.error) throw new Error(artRes.error.message);

      const art = artRes.data;
      setArticle(art);
      setTitle(art.title);
      setSubtitle(art.subtitle || '');
      setSummary(art.summary || '');
      setBodyJson(art.bodyJson || { type: 'doc', content: [] });
      setCategoryId(typeof art.categoryId === 'object' ? art.categoryId._id : art.categoryId);
      setTags(art.tags || []);
      setCelebrityIds(
        (art.celebrityIds || []).map((c: any) => (typeof c === 'object' ? c._id : c)),
      );
      setIsPremium(Boolean(art.isPremium));
      setIsFeatured(Boolean(art.isFeatured));
      setSlug(art.slug || '');
      setMetaTitle(art.seo?.metaTitle || '');
      setMetaDescription(art.seo?.metaDescription || '');
      setSources(art.sources || []);
      setCurrentVersion(art.version || 1);

      if (art.heroImageId) {
        if (typeof art.heroImageId === 'object') {
          setHeroImageId(art.heroImageId._id);
          setHeroImageAsset(art.heroImageId);
        } else {
          setHeroImageId(art.heroImageId);
          fetch(`/api/v1/media/${art.heroImageId}`)
            .then(r => r.json())
            .then(d => {
              if (d.data) setHeroImageAsset(d.data);
            })
            .catch(() => {});
        }
      } else {
        setHeroImageId(null);
        setHeroImageAsset(null);
      }

      if (catRes.data) setCategories(catRes.data);
      if (celebRes.data) setCelebritiesList(celebRes.data);

      setLoading(false);
      setSaveStatus('saved');
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      isInitialLoad.current = false;
    } catch (err: any) {
      setError(err.message || 'Failed to load article');
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  // Execute Save Request
  const saveDraft = async (isAutosave = false) => {
    if (saveStatus === 'conflict' || isInitialLoad.current) return;

    setSaveStatus('saving');
    try {
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedVersion: currentVersion,
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          summary: summary.trim(),
          bodyJson,
          categoryId: categoryId || undefined,
          tags,
          celebrityIds,
          isPremium,
          isFeatured,
          heroImageId: heroImageId || undefined,
          slug: slug.trim() || undefined,
          sources,
          seo: {
            metaTitle: metaTitle.trim() || undefined,
            metaDescription: metaDescription.trim() || undefined,
          },
          changeNote: isAutosave ? 'Autosaved revision' : 'Manual editor save',
        }),
      });

      const data = await res.json();

      if (res.status === 409) {
        // Optimistic concurrency conflict!
        setSaveStatus('conflict');
        setConflictMessage(
          data.error?.message ||
            'Another editor has modified this article. Please reload the latest revision or review changes.',
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to save draft');
      }

      // Update version counter and status
      setCurrentVersion(data.data.version);
      setArticle(data.data);
      setSaveStatus('saved');
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (err: any) {
      setError(err.message || 'Save error');
      setSaveStatus('unsaved');
    }
  };

  // Debounced Autosave Trigger
  const triggerAutosave = () => {
    if (isInitialLoad.current) return;
    setSaveStatus('unsaved');
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      saveDraft(true);
    }, 3000);
  };

  // Media Picker Handler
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
    triggerAutosave();
  };

  // Direct Drag-and-Drop / PC Upload Handler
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
      triggerAutosave();
    } catch (err: any) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      setIsDraggingOver(false);
    }
  };

  // 1-Click Approve & Publish Live
  const handleQuickPublish = async () => {
    if (!heroImageId) {
      setError('Please drag & drop or upload a cover image before publishing.');
      return;
    }

    setPublishingNow(true);
    setError(null);

    try {
      await saveDraft(false);

      const res = await fetch(`/api/v1/editorial/publishing/articles/${articleId}/quick-publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to publish article');
      }

      setArticle(data.data);
      setPublishSuccessSlug(data.data.slug || slug);
    } catch (err: any) {
      setError(err.message || 'Failed to publish article');
    } finally {
      setPublishingNow(false);
    }
  };

  // Submit for Review
  const handleSubmitForReview = async () => {
    if (!window.confirm('Submit this article for editorial review?')) return;
    try {
      await saveDraft(false);
      const res = await fetch(`/api/v1/editorial/articles/${articleId}/submit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to submit article');
      setArticle(data.data);
      alert('Article submitted for review successfully!');
    } catch (err: any) {
      alert(`Submission error: ${err.message}`);
    }
  };

  // Add Source
  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceTitle || !newSourceUrl || !newSourcePublisher) return;
    if (!/^https?:\/\//i.test(newSourceUrl.trim())) {
      alert('Source URL must be valid HTTP or HTTPS link');
      return;
    }

    const updated = [
      ...sources,
      {
        title: newSourceTitle.trim(),
        url: newSourceUrl.trim(),
        publisher: newSourcePublisher.trim(),
        notes: newSourceNotes.trim() || undefined,
      },
    ];
    setSources(updated);
    setNewSourceTitle('');
    setNewSourceUrl('');
    setNewSourcePublisher('');
    setNewSourceNotes('');
    setShowSourceForm(false);
    triggerAutosave();
  };

  const handleRemoveSource = (index: number) => {
    setSources(sources.filter((_, i) => i !== index));
    triggerAutosave();
  };

  // Add Tag
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().toLowerCase();
      if (clean && !tags.includes(clean)) {
        setTags([...tags, clean]);
        setTagInput('');
        triggerAutosave();
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
    triggerAutosave();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-zinc-400">Loading editorial workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
          {/* Top Editorial Action Header */}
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
                <span className="text-xs font-semibold text-zinc-200 truncate max-w-xs sm:max-w-md">
                  {title || 'Untitled Article'}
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
                <span className="text-[10px] font-mono text-zinc-500">v{currentVersion}</span>
              </div>
            </div>

            {/* Save Status & Actions */}
            <div className="flex items-center gap-3">
              {/* Save Status Indicator */}
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-zinc-400 mr-2">
                {saveStatus === 'saving' && (
                  <span className="text-amber-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 animate-spin" /> Saving...
                  </span>
                )}
                {saveStatus === 'saved' && (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Saved {lastSavedTime}
                  </span>
                )}
                {saveStatus === 'unsaved' && (
                  <span className="text-zinc-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Unsaved changes
                  </span>
                )}
                {saveStatus === 'conflict' && (
                  <span className="text-rose-400 flex items-center gap-1 font-bold">
                    <AlertTriangle className="w-3 h-3" /> Version Conflict
                  </span>
                )}
              </div>

              {/* Revision History Link */}
              <Link href={`/admin/articles/${articleId}/revisions`}>
                <Button variant="ghost" size="sm" title="Revision History">
                  <History className="w-3.5 h-3.5 mr-1" />
                  Revisions
                </Button>
              </Link>

              {/* Preview Button */}
              <Link href={`/admin/articles/${articleId}/preview`} target="_blank">
                <Button variant="ghost" size="sm" title="Open Preview in New Tab">
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  Preview
                </Button>
              </Link>

              {/* Save Draft */}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => saveDraft(false)}
                disabled={saveStatus === 'saving' || saveStatus === 'conflict' || publishingNow}
              >
                <Save className="w-3.5 h-3.5 mr-1" />
                Save
              </Button>

              {/* 1-Click Publish Now (for Editor / Admin / Super Admin) */}
              {isReviewer ? (
                article?.status === 'PUBLISHED' ? (
                  <Link href={`/articles/${article.slug}`} target="_blank">
                    <Button variant="secondary" size="sm">
                      <Globe className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                      View Live Article
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="crimson"
                    size="sm"
                    onClick={handleQuickPublish}
                    disabled={publishingNow || saveStatus === 'saving'}
                  >
                    {publishingNow ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 mr-1" />
                    )}
                    {publishingNow ? 'Publishing...' : 'Publish Now'}
                  </Button>
                )
              ) : (
                /* Submit for Review (for Writers) */
                (article?.status === 'DRAFT' || article?.status === 'CHANGES_REQUIRED') && (
                  <Button variant="crimson" size="sm" onClick={handleSubmitForReview}>
                    <Send className="w-3.5 h-3.5 mr-1" />
                    Submit for Review
                  </Button>
                )
              )}
            </div>
          </header>

          {/* Publish Success Banner */}
          {publishSuccessSlug && (
            <div className="bg-emerald-950/80 border-b border-emerald-800 px-6 py-3 text-xs text-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Article is now live on the Trendline website!</span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={`/articles/${publishSuccessSlug}`}
                  target="_blank"
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 transition-colors"
                >
                  Read Live Article <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  onClick={() => setPublishSuccessSlug(null)}
                  className="text-emerald-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="bg-rose-950/80 border-b border-rose-800 px-6 py-2.5 text-xs text-rose-200 flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-rose-400 hover:text-white">
                ✕
              </button>
            </div>
          )}

          {/* Concurrency Conflict Banner */}
          {saveStatus === 'conflict' && (
            <div className="bg-rose-950/80 border-b border-rose-800 px-6 py-3 flex items-center justify-between text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{conflictMessage}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={loadArticle}>
                  Reload Latest Version
                </Button>
                <Button
                  variant="crimson"
                  size="sm"
                  onClick={() => {
                    setCurrentVersion(currentVersion + 1);
                    setSaveStatus('unsaved');
                    saveDraft(false);
                  }}
                >
                  Overwrite Concurrently
                </Button>
              </div>
            </div>
          )}

          {/* Two-Column Editor Body */}
          <div className="flex-1 flex overflow-hidden">
            {/* Main Editor Canvas (Left) */}
            <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Headline */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Article Headline
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => {
                      setTitle(e.target.value);
                      triggerAutosave();
                    }}
                    placeholder="Enter engaging headline..."
                    className="w-full text-2xl lg:text-3xl font-serif font-bold bg-transparent border-b border-zinc-800 pb-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>

                {/* Subtitle / Deck */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Subtitle / Deck
                  </label>
                  <input
                    id="subtitleInput"
                    type="text"
                    value={subtitle}
                    onChange={e => {
                      setSubtitle(e.target.value);
                      triggerAutosave();
                    }}
                    placeholder="Contextual subdeck explaining the key revelation..."
                    className="w-full text-base font-sans bg-transparent border-b border-zinc-800 pb-2 text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>

                {/* Excerpt */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Excerpt / Lead Summary
                  </label>
                  <textarea
                    value={summary}
                    onChange={e => {
                      setSummary(e.target.value);
                      triggerAutosave();
                    }}
                    rows={2}
                    maxLength={500}
                    placeholder="Brief editorial summary used for social sharing and search results..."
                    className="w-full text-sm font-sans bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-colors resize-none"
                  />
                </div>

                {/* In-Article Featured Cover Photograph (Direct Drag & Drop from PC) */}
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
                  className={`space-y-3 border rounded-xl p-5 shadow-sm transition-colors ${
                    isDraggingOver
                      ? 'border-rose-500 bg-rose-950/20'
                      : 'border-zinc-800 bg-zinc-900/90'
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

                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-rose-500" />
                        Featured Cover Image
                      </label>
                      <p className="text-[11px] text-zinc-400">
                        Drag &amp; drop an image from your PC or browse to upload directly.
                      </p>
                    </div>

                    {heroImageAsset && (
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingImage}
                          className="text-xs h-7"
                        >
                          <Upload className="w-3 h-3 mr-1" />
                          Replace from PC
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={openMediaPicker}
                          className="text-xs h-7"
                        >
                          Media Library
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setHeroImageId(null);
                            setHeroImageAsset(null);
                            triggerAutosave();
                          }}
                          className="text-xs h-7 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40"
                        >
                          Remove
                        </Button>
                      </div>
                    )}
                  </div>

                  {uploadingImage ? (
                    <div className="border-2 border-dashed border-rose-500/60 rounded-xl p-10 text-center bg-zinc-950/80 space-y-2">
                      <Loader2 className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
                      <p className="text-sm font-medium text-white">
                        Uploading &amp; optimizing image...
                      </p>
                    </div>
                  ) : heroImageAsset ? (
                    <div className="space-y-3 pt-1">
                      {/* 16:9 Hero Image Display */}
                      <div className="aspect-video w-full bg-black rounded-lg overflow-hidden relative border border-zinc-800 shadow-inner group">
                        <img
                          src={heroImageAsset.publicUrl || heroImageAsset.blurDataUrl}
                          alt={heroImageAsset.altText || title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
                          style={{
                            objectPosition: `${(heroImageAsset.focalPoint?.x ?? 0.5) * 100}% ${(heroImageAsset.focalPoint?.y ?? 0.5) * 100}%`,
                          }}
                        />
                        <div className="absolute top-3 right-3 flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/75 text-emerald-300 backdrop-blur-sm border border-emerald-500/30">
                            Ready to Publish
                          </span>
                        </div>
                      </div>

                      {/* Editorial Caption & Attribution Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-zinc-950 border border-zinc-800/80 text-xs text-zinc-300">
                        <div className="space-y-0.5">
                          <p className="font-medium text-white italic">
                            {heroImageAsset.caption || heroImageAsset.altText || title}
                          </p>
                        </div>
                        <div className="text-[10px] text-zinc-500 font-mono text-right shrink-0">
                          WebP Optimized
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all space-y-3 group ${
                        isDraggingOver
                          ? 'border-rose-500 bg-rose-950/30'
                          : 'border-zinc-800 hover:border-rose-500/60 bg-zinc-950/60 hover:bg-zinc-950'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-400 group-hover:text-rose-400 group-hover:border-rose-500/40 transition-colors">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-sm text-zinc-200 block font-semibold group-hover:text-white">
                          Drag &amp; drop an image from your PC here
                        </span>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Supports JPG, PNG, WebP up to 10 MB — or click to browse files
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="crimson"
                          size="sm"
                          onClick={e => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                          className="text-xs font-medium"
                        >
                          <Upload className="w-3.5 h-3.5 mr-1.5" />
                          Choose from PC
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={e => {
                            e.stopPropagation();
                            openMediaPicker();
                          }}
                          className="text-xs font-medium"
                        >
                          Media Library
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* AI Search Suggestions Banner (If AI Draft) */}
                  {(() => {
                    const rawSuggestions = article?.imageSearchSuggestions;
                    const queriesList: string[] = Array.isArray(rawSuggestions)
                      ? rawSuggestions
                      : rawSuggestions?.queries || [];
                    const subject = rawSuggestions?.suggestedSubject;
                    const caption = rawSuggestions?.suggestedCaption;

                    if (queriesList.length === 0 && !subject) return null;

                    return (
                      <div className="mt-3 p-3.5 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>AI Image Lead Recommendations</span>
                          </div>
                          {subject && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                              Subject: {subject}
                            </span>
                          )}
                        </div>

                        {caption && (
                          <p className="text-[11px] text-zinc-400 italic">
                            Suggested Caption: &ldquo;{caption}&rdquo;
                          </p>
                        )}

                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-mono text-zinc-500 font-bold block">
                            Recommended Press Stills / Wire Queries (1-Click Copy):
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {queriesList.map((query: string, qIdx: number) => (
                              <button
                                key={qIdx}
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(query);
                                  alert(`Copied query to clipboard: "${query}"`);
                                }}
                                className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-[11px] text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors font-mono"
                                title="Click to copy search query"
                              >
                                <span>{query}</span>
                                <span className="text-[9px] text-rose-400 font-bold">COPY</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Rich-Text Tiptap Body */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Article Body (Structured Tiptap Prose)
                  </label>
                  <TiptapEditor
                    initialContent={bodyJson}
                    onChange={(json, _text, _words) => {
                      setBodyJson(json);
                      triggerAutosave();
                    }}
                  />
                </div>

                {/* Sources & Citations Section */}
                <div className="border border-zinc-800 rounded-xl p-5 bg-zinc-900 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Source References</h3>
                      <p className="text-xs text-zinc-400">
                        Primary newsroom citations (HTTP/HTTPS only).
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      onClick={() => setShowSourceForm(!showSourceForm)}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add Source
                    </Button>
                  </div>

                  {/* Add Source Drawer / Form */}
                  {showSourceForm && (
                    <form
                      onSubmit={handleAddSource}
                      className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          placeholder="Source Headline / Title *"
                          value={newSourceTitle}
                          onChange={e => setNewSourceTitle(e.target.value)}
                          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                          required
                        />
                        <input
                          type="text"
                          placeholder="Publisher (e.g. Variety, Deadline) *"
                          value={newSourcePublisher}
                          onChange={e => setNewSourcePublisher(e.target.value)}
                          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                          required
                        />
                        <input
                          type="url"
                          placeholder="https://..."
                          value={newSourceUrl}
                          onChange={e => setNewSourceUrl(e.target.value)}
                          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                          required
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Internal verification notes (optional)..."
                        value={newSourceNotes}
                        onChange={e => setNewSourceNotes(e.target.value)}
                        className="w-full px-3 py-2 rounded bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          onClick={() => setShowSourceForm(false)}
                        >
                          Cancel
                        </Button>
                        <Button variant="crimson" size="sm" type="submit">
                          Add Citation
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Sources List */}
                  {sources.length === 0 ? (
                    <div className="text-center py-4 text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
                      No sources cited yet. Add at least one verified primary source before
                      editorial review.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sources.map((src, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-white">{src.title}</span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400">
                                {src.publisher}
                              </span>
                            </div>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-zinc-500 hover:text-rose-400 truncate max-w-md block flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              {src.url}
                            </a>
                            {src.notes && (
                              <p className="text-[11px] text-zinc-400 italic">{src.notes}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSource(index)}
                            className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Settings Sidebar (Taxonomy, SEO, Media) */}
            <aside className="w-80 border-l border-zinc-800 bg-zinc-900/60 p-5 overflow-y-auto space-y-6 shrink-0 hidden md:block">
              {/* Category */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">Primary Category</label>
                <select
                  value={categoryId}
                  onChange={e => {
                    setCategoryId(e.target.value);
                    triggerAutosave();
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                >
                  {categories.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">Tags</label>
                <input
                  type="text"
                  placeholder="Type tag & press enter..."
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tags.map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[11px]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Related Celebrities */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">Related Celebrities</label>
                <select
                  value=""
                  onChange={e => {
                    const id = e.target.value;
                    if (id && !celebrityIds.includes(id)) {
                      setCelebrityIds([...celebrityIds, id]);
                      triggerAutosave();
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="">Select Celebrity...</option>
                  {celebritiesList.map(celeb => (
                    <option key={celeb._id} value={celeb._id}>
                      {celeb.name}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1 pt-1">
                  {celebrityIds.map(cid => {
                    const found = celebritiesList.find(c => c._id === cid);
                    return (
                      <span
                        key={cid}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-300 text-[11px]"
                      >
                        {found?.name || cid}
                        <button
                          type="button"
                          onClick={() => {
                            setCelebrityIds(celebrityIds.filter(id => id !== cid));
                            triggerAutosave();
                          }}
                          className="hover:text-rose-100"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Access Classification */}
              <div className="space-y-3 pt-3 border-t border-zinc-800">
                <label className="text-xs font-semibold text-zinc-300">
                  Content Classification
                </label>
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPremium}
                    onChange={e => {
                      setIsPremium(e.target.checked);
                      triggerAutosave();
                    }}
                    className="rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-0"
                  />
                  <span>Trendline Plus Premium</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={e => {
                      setIsFeatured(e.target.checked);
                      triggerAutosave();
                    }}
                    className="rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-0"
                  />
                  <span>Featured Headline</span>
                </label>
              </div>

              {/* Slug */}
              <div className="space-y-2 pt-3 border-t border-zinc-800">
                <label className="text-xs font-semibold text-zinc-300">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={e => {
                    setSlug(e.target.value);
                    triggerAutosave();
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-300 focus:outline-none focus:border-rose-500"
                />
                <p className="text-[10px] text-zinc-500">
                  Canonical URL: <span className="font-mono">/article/{slug || '...'}</span>
                </p>
              </div>

              {/* SEO Settings */}
              <div className="space-y-3 pt-3 border-t border-zinc-800">
                <h4 className="text-xs font-semibold text-zinc-300">SEO Settings</h4>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Meta Title</span>
                    <span className={metaTitle.length > 60 ? 'text-amber-400' : ''}>
                      {metaTitle.length}/60
                    </span>
                  </div>
                  <input
                    id="metaTitleInput"
                    type="text"
                    placeholder="SEO Meta Title..."
                    value={metaTitle}
                    onChange={e => {
                      setMetaTitle(e.target.value);
                      triggerAutosave();
                    }}
                    maxLength={100}
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Meta Description</span>
                    <span className={metaDescription.length > 160 ? 'text-amber-400' : ''}>
                      {metaDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    id="metaDescriptionInput"
                    placeholder="SEO Meta Description..."
                    value={metaDescription}
                    onChange={e => {
                      setMetaDescription(e.target.value);
                      triggerAutosave();
                    }}
                    rows={2}
                    maxLength={200}
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-rose-500 resize-none"
                  />
                </div>

                {/* SERP Preview */}
                <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                  <p className="text-[10px] uppercase font-mono text-zinc-500 font-bold">
                    Search Preview
                  </p>
                  <p className="text-xs font-semibold text-blue-400 truncate hover:underline cursor-pointer">
                    {metaTitle || title || 'Article Headline'} — Trendline
                  </p>
                  <p className="text-[10px] font-mono text-emerald-500 truncate">
                    https://trendline.news/article/{slug || '...'}
                  </p>
                  <p className="text-[11px] text-zinc-400 line-clamp-2">
                    {metaDescription || summary || 'Editorial summary description.'}
                  </p>
                </div>
              </div>

              {/* Author & Revision Details */}
              <div className="pt-3 border-t border-zinc-800 text-[11px] text-zinc-500 space-y-1 font-mono">
                <div>Author: {article?.author?.name || 'Staff Writer'}</div>
                <div>Revision: #{currentVersion}</div>
                <div>Created: {new Date(article?.createdAt).toLocaleDateString()}</div>
              </div>
            </aside>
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
                    ✕
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {loadingMediaPicker ? (
                    <div className="h-48 flex items-center justify-center text-xs text-zinc-500">
                      Loading media library...
                    </div>
                  ) : mediaPickerItems.length === 0 ? (
                    <div className="h-48 border border-dashed border-zinc-800 rounded-lg flex flex-col items-center justify-center text-zinc-500 space-y-2">
                      <ImageIcon className="w-8 h-8 text-zinc-600" />
                      <p className="text-xs">No media assets found in library.</p>
                      <Link href="/admin/media" target="_blank">
                        <Button variant="outline" size="sm">
                          Go to Media Library to Upload
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {mediaPickerItems.map(item => (
                        <div
                          key={item._id}
                          onClick={() => handleSelectFeaturedMedia(item)}
                          className="group bg-zinc-950 border border-zinc-800 hover:border-rose-500 rounded-lg overflow-hidden cursor-pointer transition-all space-y-1.5 p-2"
                        >
                          <div className="aspect-video bg-black rounded overflow-hidden relative">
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
                          <p className="text-[11px] text-zinc-200 font-medium truncate">
                            {item.altText}
                          </p>
                          <p className="text-[9px] text-zinc-500 font-mono truncate">
                            {item.attribution}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-zinc-800">
                  <Link
                    href="/admin/media"
                    target="_blank"
                    className="text-xs text-rose-400 hover:underline flex items-center gap-1 font-mono"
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
