import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ImageFallback } from '../editorial/ImageFallback';

export interface MediaAssetCardProps {
  id: string;
  title: string;
  imageUrl?: string;
  dimensions: string;
  fileSizeBytes: string;
  licenseType: string;
  attribution: string;
  rightsVerificationStatus: 'verified' | 'unverified' | 'rejected';
  onSelect?: () => void;
}

export function MediaAssetCard({
  title,
  imageUrl,
  dimensions,
  fileSizeBytes,
  licenseType,
  attribution,
  rightsVerificationStatus,
  onSelect,
}: MediaAssetCardProps) {
  return (
    <div
      onClick={onSelect}
      className="group rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm hover:shadow-card transition-all cursor-pointer flex flex-col justify-between"
    >
      <div className="relative">
        <ImageFallback src={imageUrl} alt={title} aspectRatio="16/9" />
        <div className="absolute top-2 right-2">
          {rightsVerificationStatus === 'verified' && (
            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white shadow">
              <CheckCircle2 className="w-3 h-3" />
              Rights Cleared
            </span>
          )}
          {rightsVerificationStatus === 'unverified' && (
            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 shadow">
              <AlertCircle className="w-3 h-3" />
              Unverified
            </span>
          )}
        </div>
      </div>

      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
        <div>
          <h4 className="text-xs font-bold text-zinc-950 dark:text-zinc-100 line-clamp-1 group-hover:text-rose-600 transition-colors">
            {title}
          </h4>
          <p className="text-[10px] text-zinc-400 truncate">Photo: {attribution}</p>
        </div>

        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>
            {dimensions} ({fileSizeBytes})
          </span>
          <span className="uppercase">{licenseType}</span>
        </div>
      </div>
    </div>
  );
}
