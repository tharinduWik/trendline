'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Badge } from '../ui/Badge';

export interface BreakingItem {
  id: string;
  headline: string;
  slug: string;
  category: string;
}

export function BreakingNewsTicker({ items = [] }: { items?: BreakingItem[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const current = items[currentIndex] || items[0];
  if (!current) return null;

  return (
    <div className="w-full bg-zinc-950 text-white border-b border-zinc-800 text-xs py-2 px-4 select-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <Badge variant="breaking" size="sm">
            Breaking
          </Badge>

          <Link
            href={`/articles/${current.slug}`}
            className="font-medium hover:text-rose-400 truncate text-xs flex items-center gap-1.5 transition-colors"
          >
            <span className="text-zinc-400 font-mono text-[10px] uppercase">
              [{current.category}]
            </span>
            <span className="font-sans font-bold">{current.headline}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
            {currentIndex + 1} of {items.length}
          </span>
          <button
            onClick={() => setCurrentIndex((currentIndex + 1) % items.length)}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
            aria-label="Next breaking story"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
