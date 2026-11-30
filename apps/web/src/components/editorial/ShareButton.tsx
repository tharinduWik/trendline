'use client';

import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export function ShareButton({
  slug,
  title,
  compact = false,
}: {
  slug: string;
  title: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/articles/${slug}`;
    if (navigator.share) await navigator.share({ title, url });
    else await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex items-center gap-1 rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800 ${compact ? 'text-xs' : 'text-sm'}`}
      aria-label={`Share ${title}`}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
      {!compact && <span>{copied ? 'Copied' : 'Share'}</span>}
    </button>
  );
}
