'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSession } from '@/lib/auth-client';
import {
  Upload,
  Image as ImageIcon,
  Grid,
  List,
  Search,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Info,
  Trash2,
  ExternalLink,
  Target,
  Maximize2,
} from 'lucide-react';

interface MediaAssetItem {
  _id: string;
  checksum: string;
  originalFilename: string;
  altText: string;
  caption?: string;
  photographer?: string;
  copyrightOwner?: string;
  originalSourceUrl?: string;
  licenseType: string;
  attribution: string;
  modificationPermissions: 'allowCropAndResize' | 'noModification';
  rightsVerificationStatus:
    'unverified' | 'verified' | 'rejected' | 'expired' | 'revoked' | 'restricted';
  rightsReviewNotes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  originalDimensions: { width: number; height: number };
  optimizedDimensions: { width: number; height: number };
  originalSizeBytes: number;
  optimizedSizeBytes: number;
  aspectRatio: number;
  focalPoint?: { x: number; y: number };
  blurDataUrl?: string;
  r2Keys?: {
    draftOptimizedKey?: string;
    publicOptimizedKey?: string;
  };
  publicUrl?: string;
  usageCount: number;
  createdAt: string;
}

export default function MediaLibraryPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || 'reader';
  const isReviewer = ['editor', 'admin', 'super_admin'].includes(userRole);

  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [filterRights, setFilterRights] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<MediaAssetItem | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadAttribution, setUploadAttribution] = useState('');
  const [uploadLicenseType, setUploadLicenseType] = useState('editorial-use-only');
  const [uploadPhotographer, setUploadPhotographer] = useState('');
  const [uploadSourceUrl, setUploadSourceUrl] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Rights review modal / drawer state
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Focal point state in drawer
  const [focalPoint, setFocalPoint] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [activeCropAspect, setActiveCropAspect] = useState<'original' | '16:9' | '4:3' | '1:1'>(
    'original',
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/api/v1/media?limit=50';
      if (filterRights !== 'ALL') {
        url += `&rightsVerificationStatus=${filterRights.toLowerCase()}`;
      }
      if (searchQuery.trim()) {
        url += `&search=${encodeURIComponent(searchQuery.trim())}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.data) {
        setAssets(data.data);
      }
    } catch (err: any) {
      console.error('Failed to load media assets', err);
    } finally {
      setLoading(false);
    }
  }, [filterRights, searchQuery]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  // Fetch presigned preview URL for selected asset
  useEffect(() => {
    if (selectedAsset) {
      setFocalPoint(selectedAsset.focalPoint || { x: 0.5, y: 0.5 });
      setReviewNotes(selectedAsset.rightsReviewNotes || '');
      setActionError(null);
      setActionSuccess(null);

      if (selectedAsset.publicUrl) {
        setPreviewUrls(prev => ({ ...prev, [selectedAsset._id]: selectedAsset.publicUrl! }));
      } else if (!previewUrls[selectedAsset._id]) {
        fetch(`/api/v1/media/${selectedAsset._id}/preview-url`)
          .then(r => r.json())
          .then(d => {
            if (d.data?.previewUrl) {
              setPreviewUrls(prev => ({ ...prev, [selectedAsset._id]: d.data.previewUrl }));
            }
          })
          .catch(() => {});
      }
    }
  }, [selectedAsset]);

  // Handle single file upload
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError('Please select an image file to upload.');
      return;
    }
    if (!uploadAltText.trim()) {
      setUploadError('Alternative text (altText) is mandatory for accessibility.');
      return;
    }
    if (!uploadAttribution.trim()) {
      setUploadError('Attribution (photographer or agency) is mandatory.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadProgress(30);

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('altText', uploadAltText.trim());
    formData.append('attribution', uploadAttribution.trim());
    formData.append('licenseType', uploadLicenseType);
    if (uploadPhotographer.trim()) formData.append('photographer', uploadPhotographer.trim());
    if (uploadSourceUrl.trim()) formData.append('originalSourceUrl', uploadSourceUrl.trim());
    if (uploadCaption.trim()) formData.append('caption', uploadCaption.trim());

    try {
      setUploadProgress(60);
      const res = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to upload and process image.');
      }
      setUploadProgress(100);
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadAltText('');
      setUploadAttribution('');
      setUploadPhotographer('');
      setUploadSourceUrl('');
      setUploadCaption('');
      loadMedia();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  // Review rights action
  const handleReviewRights = async (decision: 'verified' | 'rejected' | 'revoked') => {
    if (!selectedAsset) return;
    if (!reviewNotes.trim()) {
      setActionError('Reviewer notes are mandatory when reviewing rights.');
      return;
    }

    try {
      const res = await fetch(`/api/v1/media/${selectedAsset._id}/review-rights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          notes: reviewNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to update rights.');

      setSelectedAsset(data.data);
      setActionSuccess(`Rights marked as ${decision.toUpperCase()} successfully.`);
      loadMedia();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // Save focal point
  const handleSaveFocalPoint = async () => {
    if (!selectedAsset) return;
    try {
      const res = await fetch(`/api/v1/media/${selectedAsset._id}/crop`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focalPoint,
          crops: {},
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to save focal point.');
      setSelectedAsset(data.data);
      setActionSuccess('Focal point saved successfully.');
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // Safe delete media
  const handleDeleteMedia = async () => {
    if (!selectedAsset) return;
    if (
      !window.confirm(
        'Permanently delete this media asset? This action will check all article references.',
      )
    )
      return;

    try {
      const res = await fetch(`/api/v1/media/${selectedAsset._id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to delete media asset.');

      setSelectedAsset(null);
      loadMedia();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
          {/* Top Bar */}
          <header className="h-16 border-b border-zinc-800 bg-zinc-900 px-6 flex items-center justify-between shrink-0">
            <div>
              <h1 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-rose-500" />
                Media Asset Library
              </h1>
              <p className="text-xs text-zinc-400 font-mono">
                Single-Image Strategy: 1200px Max WebP • 75 Quality • EXIF Auto-Oriented
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="crimson" size="sm" onClick={() => setShowUploadModal(true)}>
                <Upload className="w-4 h-4 mr-1.5" />
                Upload Image
              </Button>
            </div>
          </header>

          {/* Informational Banner: Manual Acquisition Workflow */}
          <div className="bg-zinc-900/80 border-b border-zinc-800 px-6 py-2.5 flex items-start gap-3 text-xs text-zinc-300">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-white">Manual Image Acquisition Policy:</span>
              <span className="text-zinc-400 block sm:inline sm:ml-1">
                Editorial staff must manually discover and download legally authorized photographs.
                Automated scraping and AI photo generation are prohibited. Recommended sources:
              </span>{' '}
              <a
                href="https://commons.wikimedia.org"
                target="_blank"
                rel="noreferrer"
                className="text-rose-400 underline hover:text-rose-300 inline-flex items-center gap-0.5"
              >
                Wikimedia Commons <ExternalLink className="w-2.5 h-2.5" />
              </a>
              ,{' '}
              <a
                href="https://openverse.org"
                target="_blank"
                rel="noreferrer"
                className="text-rose-400 underline hover:text-rose-300 inline-flex items-center gap-0.5"
              >
                Openverse <ExternalLink className="w-2.5 h-2.5" />
              </a>
              , or verified celebrity publicist press releases.
            </div>
          </div>

          {/* Search, Filter & View Controls */}
          <div className="p-6 pb-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              {['ALL', 'UNVERIFIED', 'VERIFIED', 'REJECTED'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterRights(status)}
                  className={`text-xs px-3 py-1.5 rounded-full font-mono transition-colors ${
                    filterRights === status
                      ? 'bg-rose-600 text-white font-bold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800'
                  }`}
                >
                  {status === 'ALL' ? 'All Images' : status}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search caption, alt text, photographer..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-64 bg-zinc-900 border border-zinc-800 rounded pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center border border-zinc-800 rounded bg-zinc-900 p-0.5">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                  title="Grid View"
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded ${viewMode === 'table' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Main Media Grid / List Canvas */}
          <div className="flex-1 overflow-y-auto p-6 pt-2">
            {loading ? (
              <div className="h-64 flex items-center justify-center text-xs text-zinc-500">
                Loading media assets...
              </div>
            ) : assets.length === 0 ? (
              <div className="h-64 border border-dashed border-zinc-800 rounded-lg flex flex-col items-center justify-center text-zinc-500 space-y-2">
                <ImageIcon className="w-8 h-8 text-zinc-600" />
                <p className="text-xs">No media assets found matching the selected filters.</p>
                <Button variant="outline" size="sm" onClick={() => setShowUploadModal(true)}>
                  Upload First Image
                </Button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {assets.map(asset => (
                  <div
                    key={asset._id}
                    onClick={() => setSelectedAsset(asset)}
                    className={`group bg-zinc-900 border rounded-lg overflow-hidden cursor-pointer transition-all hover:border-zinc-700 ${
                      selectedAsset?._id === asset._id
                        ? 'border-rose-500 ring-1 ring-rose-500'
                        : 'border-zinc-800'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-zinc-950 relative overflow-hidden flex items-center justify-center">
                      {asset.blurDataUrl ? (
                        <img
                          src={asset.publicUrl || asset.blurDataUrl}
                          alt={asset.altText}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          style={{
                            objectPosition: `${(asset.focalPoint?.x ?? 0.5) * 100}% ${(asset.focalPoint?.y ?? 0.5) * 100}%`,
                          }}
                        />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-zinc-700" />
                      )}
                      <div className="absolute top-1.5 right-1.5">
                        <Badge
                          variant={
                            asset.rightsVerificationStatus === 'verified'
                              ? 'success'
                              : asset.rightsVerificationStatus === 'unverified'
                                ? 'warning'
                                : 'crimson'
                          }
                          size="sm"
                        >
                          {asset.rightsVerificationStatus}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-2.5 space-y-1">
                      <p className="text-xs font-semibold text-zinc-200 truncate">
                        {asset.altText}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                        <span>
                          {asset.optimizedDimensions?.width}x{asset.optimizedDimensions?.height}
                        </span>
                        <span>{Math.round(asset.optimizedSizeBytes / 1024)} KB</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-950/80 text-[10px] font-mono uppercase text-zinc-400 border-b border-zinc-800">
                    <tr>
                      <th className="py-2.5 px-4">Asset</th>
                      <th className="py-2.5 px-4">Attribution / Source</th>
                      <th className="py-2.5 px-4">License</th>
                      <th className="py-2.5 px-4">Dimensions</th>
                      <th className="py-2.5 px-4">Size</th>
                      <th className="py-2.5 px-4">Rights Status</th>
                      <th className="py-2.5 px-4">Usage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {assets.map(asset => (
                      <tr
                        key={asset._id}
                        onClick={() => setSelectedAsset(asset)}
                        className={`hover:bg-zinc-800/50 cursor-pointer ${
                          selectedAsset?._id === asset._id ? 'bg-zinc-800/80' : ''
                        }`}
                      >
                        <td className="py-2.5 px-4 flex items-center gap-3">
                          <div className="w-10 h-8 bg-zinc-950 rounded overflow-hidden shrink-0 border border-zinc-800">
                            {asset.blurDataUrl && (
                              <img
                                src={asset.publicUrl || asset.blurDataUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <span className="font-medium text-white truncate max-w-xs">
                            {asset.altText}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-zinc-400">{asset.attribution}</td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-300">
                          {asset.licenseType}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-zinc-400">
                          {asset.optimizedDimensions?.width}x{asset.optimizedDimensions?.height}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-zinc-400">
                          {Math.round(asset.optimizedSizeBytes / 1024)} KB
                        </td>
                        <td className="py-2.5 px-4">
                          <Badge
                            variant={
                              asset.rightsVerificationStatus === 'verified'
                                ? 'success'
                                : asset.rightsVerificationStatus === 'unverified'
                                  ? 'warning'
                                  : 'crimson'
                            }
                            size="sm"
                          >
                            {asset.rightsVerificationStatus}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-zinc-400">
                          {asset.usageCount || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Details Drawer (Right-Side Panel when an asset is selected) */}
          {selectedAsset && (
            <div className="w-96 border-l border-zinc-800 bg-zinc-900 flex flex-col h-full absolute right-0 top-16 bottom-0 z-20 shadow-2xl overflow-y-auto p-5 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-rose-500" />
                  Media Asset Details
                </h3>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="text-zinc-500 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Action Banner */}
              {actionError && (
                <div className="bg-rose-950/80 border border-rose-800 p-2.5 rounded text-xs text-rose-200">
                  {actionError}
                </div>
              )}
              {actionSuccess && (
                <div className="bg-emerald-950/80 border border-emerald-800 p-2.5 rounded text-xs text-emerald-200">
                  {actionSuccess}
                </div>
              )}

              {/* Image Preview with Interactive Focal Point Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-mono uppercase text-zinc-400 font-semibold flex items-center gap-1">
                    <Target className="w-3 h-3 text-rose-400" />
                    Preview & Focal Point
                  </label>
                  <span className="text-[10px] font-mono text-zinc-500">
                    X: {Math.round(focalPoint.x * 100)}% Y: {Math.round(focalPoint.y * 100)}%
                  </span>
                </div>

                {/* Aspect Ratio Preview Toggles */}
                <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded border border-zinc-800 text-[10px] font-mono">
                  {(['original', '16:9', '4:3', '1:1'] as const).map(aspect => (
                    <button
                      key={aspect}
                      onClick={() => setActiveCropAspect(aspect)}
                      className={`flex-1 py-1 rounded transition-colors ${
                        activeCropAspect === aspect
                          ? 'bg-zinc-800 text-white font-bold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {aspect}
                    </button>
                  ))}
                </div>

                <div
                  className={`bg-black rounded-lg overflow-hidden relative cursor-crosshair border border-zinc-800 flex items-center justify-center ${
                    activeCropAspect === '16:9'
                      ? 'aspect-video'
                      : activeCropAspect === '4:3'
                        ? 'aspect-[4/3]'
                        : activeCropAspect === '1:1'
                          ? 'aspect-square'
                          : ''
                  }`}
                  style={{ maxHeight: '240px' }}
                  onClick={e => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Number(((e.clientX - rect.left) / rect.width).toFixed(3));
                    const y = Number(((e.clientY - rect.top) / rect.height).toFixed(3));
                    setFocalPoint({ x, y });
                  }}
                >
                  <img
                    src={previewUrls[selectedAsset._id] || selectedAsset.blurDataUrl}
                    alt={selectedAsset.altText}
                    className="w-full h-full object-cover"
                    style={{
                      objectPosition: `${focalPoint.x * 100}% ${focalPoint.y * 100}%`,
                    }}
                  />
                  {/* Focal point indicator crosshair */}
                  <div
                    className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 border-2 border-rose-500 rounded-full shadow pointer-events-none"
                    style={{ left: `${focalPoint.x * 100}%`, top: `${focalPoint.y * 100}%` }}
                  >
                    <div className="w-1 h-1 bg-white rounded-full mx-auto my-1.5" />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button variant="secondary" size="sm" onClick={handleSaveFocalPoint}>
                    Save Focal Point
                  </Button>
                </div>
              </div>

              {/* Single Optimized Image Technical Metrics */}
              <div className="bg-zinc-950 p-3 rounded border border-zinc-800 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-zinc-400">
                  <span>Output Format:</span>
                  <span className="text-white font-bold">WebP (Optimized)</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Dimensions:</span>
                  <span className="text-white">
                    {selectedAsset.optimizedDimensions?.width} ×{' '}
                    {selectedAsset.optimizedDimensions?.height} px
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Aspect Ratio:</span>
                  <span className="text-white">{selectedAsset.aspectRatio}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Optimized Size:</span>
                  <span className="text-white">
                    {Math.round(selectedAsset.optimizedSizeBytes / 1024)} KB
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Original Size:</span>
                  <span className="text-zinc-500">
                    {Math.round(selectedAsset.originalSizeBytes / 1024)} KB
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Compression Savings:</span>
                  <span className="text-emerald-400 font-bold">
                    {Math.round(
                      ((selectedAsset.originalSizeBytes - selectedAsset.optimizedSizeBytes) /
                        selectedAsset.originalSizeBytes) *
                        100,
                    )}
                    %
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Storage Visibility:</span>
                  <span className="text-zinc-300">
                    {selectedAsset.publicUrl
                      ? 'Public (media-assets)'
                      : 'Private Draft (media-drafts)'}
                  </span>
                </div>
              </div>

              {/* Metadata Fields */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-mono text-zinc-400">
                    Alt Text (Accessibility)
                  </label>
                  <p className="text-white font-medium bg-zinc-950 p-2 rounded border border-zinc-800 mt-1">
                    {selectedAsset.altText}
                  </p>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-zinc-400">
                    Attribution / Agency
                  </label>
                  <p className="text-white font-medium bg-zinc-950 p-2 rounded border border-zinc-800 mt-1">
                    {selectedAsset.attribution}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-mono text-zinc-400">Photographer</label>
                    <p className="text-zinc-300 bg-zinc-950 p-2 rounded border border-zinc-800 mt-1">
                      {selectedAsset.photographer || '—'}
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-zinc-400">License</label>
                    <p className="text-zinc-300 bg-zinc-950 p-2 rounded border border-zinc-800 mt-1 font-mono">
                      {selectedAsset.licenseType}
                    </p>
                  </div>
                </div>

                {selectedAsset.originalSourceUrl && (
                  <div>
                    <label className="text-[11px] font-mono text-zinc-400">
                      Original Source URL
                    </label>
                    <a
                      href={selectedAsset.originalSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-rose-400 underline truncate block mt-1 hover:text-rose-300"
                    >
                      {selectedAsset.originalSourceUrl}
                    </a>
                  </div>
                )}
              </div>

              {/* Rights Verification Action Workspace (Editor/Admin Only) */}
              <div className="border-t border-zinc-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase font-bold text-zinc-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-rose-400" />
                    Rights Clearance
                  </h4>
                  <Badge
                    variant={
                      selectedAsset.rightsVerificationStatus === 'verified'
                        ? 'success'
                        : selectedAsset.rightsVerificationStatus === 'unverified'
                          ? 'warning'
                          : 'crimson'
                    }
                  >
                    {selectedAsset.rightsVerificationStatus}
                  </Badge>
                </div>

                {isReviewer && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-zinc-400">Reviewer Notes</label>
                    <textarea
                      id="rightsReviewNotes"
                      value={reviewNotes}
                      onChange={e => setReviewNotes(e.target.value)}
                      placeholder="Confirm source legitimacy, copyright terms, or enter rejection reason..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500 h-16"
                    />

                    <div className="flex items-center gap-2">
                      <Button
                        variant="crimson"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleReviewRights('verified')}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Approve Rights
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleReviewRights('rejected')}
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        Reject
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-400 hover:text-rose-300"
                        onClick={() => handleReviewRights('revoked')}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Safe Deletion Button */}
              <div className="border-t border-zinc-800 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-rose-400 hover:text-rose-300 border-zinc-800"
                  onClick={handleDeleteMedia}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                  Delete Media Asset
                </Button>
              </div>
            </div>
          )}

          {/* Upload Modal */}
          {showUploadModal && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-lg w-full p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <h3 className="text-base font-serif font-bold text-white flex items-center gap-2">
                    <Upload className="w-4 h-4 text-rose-500" />
                    Upload Authorized Image
                  </h3>
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="text-zinc-500 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                {uploadError && (
                  <div className="bg-rose-950/80 border border-rose-800 p-2.5 rounded text-xs text-rose-200">
                    {uploadError}
                  </div>
                )}

                <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
                  {/* Dropzone */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-zinc-700 hover:border-rose-500 rounded-lg p-6 text-center cursor-pointer bg-zinc-950/50 transition-colors"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={e => {
                        if (e.target.files?.[0]) setUploadFile(e.target.files[0]);
                      }}
                      className="hidden"
                    />
                    <ImageIcon className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
                    {uploadFile ? (
                      <div className="text-zinc-200 font-medium">
                        {uploadFile.name} ({Math.round(uploadFile.size / 1024)} KB)
                      </div>
                    ) : (
                      <>
                        <p className="text-zinc-300 font-medium">
                          Click to browse or drag photograph here
                        </p>
                        <p className="text-zinc-500 text-[11px] mt-1 font-mono">
                          JPEG, PNG, WebP • Max 10MB • Decoded up to 25 MP
                        </p>
                      </>
                    )}
                  </div>

                  {/* Mandatory Metadata */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">
                      Alternative Text (Alt Text) *
                    </label>
                    <input
                      id="uploadAltText"
                      type="text"
                      required
                      placeholder="Descriptive text for accessibility & SEO..."
                      value={uploadAltText}
                      onChange={e => setUploadAltText(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-zinc-400">
                        Attribution / Agency *
                      </label>
                      <input
                        id="uploadAttribution"
                        type="text"
                        required
                        placeholder="e.g. Getty Images, AP, Staff"
                        value={uploadAttribution}
                        onChange={e => setUploadAttribution(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-zinc-400">License Type</label>
                      <select
                        value={uploadLicenseType}
                        onChange={e => setUploadLicenseType(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                      >
                        <option value="editorial-use-only">Editorial Use Only</option>
                        <option value="creative-commons-attribution">CC BY (Attribution)</option>
                        <option value="cc0-public-domain">CC0 Public Domain</option>
                        <option value="commercially-licensed">Commercially Licensed</option>
                        <option value="directly-authorized">Directly Authorized Press</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-zinc-400">Photographer</label>
                      <input
                        type="text"
                        placeholder="Photographer name"
                        value={uploadPhotographer}
                        onChange={e => setUploadPhotographer(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-zinc-400">Source URL</label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={uploadSourceUrl}
                        onChange={e => setUploadSourceUrl(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">
                      Caption (Optional)
                    </label>
                    <input
                      id="uploadCaption"
                      type="text"
                      placeholder="Contextual editorial caption..."
                      value={uploadCaption}
                      onChange={e => setUploadCaption(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  {isUploading && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose-600 transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[10px] font-mono text-zinc-400 text-center">
                        Processing image via Sharp (WebP 1200px @ 75q)...
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowUploadModal(false)}
                      disabled={isUploading}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="crimson" size="sm" disabled={isUploading}>
                      {isUploading ? 'Optimizing...' : 'Upload & Process'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
