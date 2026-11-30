'use client';

import React, { useState } from 'react';

export interface ImageFallbackProps {
  src?: string;
  alt: string;
  aspectRatio?: '16/9' | '4/3' | '1/1' | '3/2';
  caption?: string;
  attribution?: string;
  className?: string;
  priority?: boolean;
  width?: number;
  height?: number;
  focalPoint?: { x: number; y: number };
}

export function ImageFallback({
  src,
  alt,
  aspectRatio = '16/9',
  caption,
  attribution,
  className = '',
  priority = false,
  width = 1200,
  height = 675,
  focalPoint = { x: 0.5, y: 0.5 },
}: ImageFallbackProps) {
  const [failed, setFailed] = useState(false);
  const aspectClass = {
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    '1/1': 'aspect-square',
    '3/2': 'aspect-[3/2]',
  }[aspectRatio];

  return (
    <figure
      className={`relative w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800/80 rounded ${className}`}
    >
      <div className={`w-full ${aspectClass} relative overflow-hidden group`}>
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            onError={() => setFailed(true)}
            style={{ objectPosition: `${focalPoint.x * 100}% ${focalPoint.y * 100}%` }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          /* Neutral Editorial Placeholder */
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-900 p-4 text-center select-none">
            <svg
              className="w-10 h-10 text-zinc-400 dark:text-zinc-600 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {alt || 'Editorial Photograph'}
            </span>
          </div>
        )}
      </div>

      {(caption || attribution) && (
        <figcaption className="mt-1.5 px-1 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-2">
          {caption && <span className="italic truncate">{caption}</span>}
          {attribution && (
            <span className="shrink-0 uppercase font-mono text-[9px] tracking-wide text-zinc-400">
              Photo: {attribution}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
