'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bookmark } from 'lucide-react';

export function BookmarkButton({
  articleId,
  compact = false,
  initialBookmarked = false,
}: {
  articleId: string;
  compact?: boolean;
  initialBookmarked?: boolean;
}) {
  const pathname = usePathname();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    const response = await fetch(`/api/v1/account/bookmarks/${articleId}`, {
      method: bookmarked ? 'DELETE' : 'POST',
    });
    if (response.status === 401) {
      window.location.assign(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (response.ok) setBookmarked(!bookmarked);
    setBusy(false);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? 'Remove saved story' : 'Save story'}
      className={`inline-flex items-center gap-1 rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-zinc-800 ${compact ? 'text-xs' : 'text-sm'}`}
    >
      <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-rose-600 text-rose-600' : ''}`} />
      {!compact && <span>{bookmarked ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
