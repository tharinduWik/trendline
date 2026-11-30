import React from 'react';
import Link from 'next/link';

export interface BrandLogoProps {
  variant?: 'full' | 'compact' | 'symbol' | 'wordmark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  href?: string;
  showTagline?: boolean;
  tone?: 'auto' | 'light';
  onClick?: () => void;
}

export function BrandLogo({
  variant = 'full',
  size = 'md',
  className = '',
  href = '/',
  showTagline = true,
  tone = 'auto',
  onClick,
}: BrandLogoProps) {
  // Height / scale multipliers
  const sizeMap = {
    sm: { symbol: 'w-7 h-7', text: 'text-xl', tagline: 'text-[8px]', gap: 'gap-2' },
    md: { symbol: 'w-9 h-9', text: 'text-2xl', tagline: 'text-[9px]', gap: 'gap-2.5' },
    lg: { symbol: 'w-11 h-11', text: 'text-3xl', tagline: 'text-[10px]', gap: 'gap-3' },
    xl: { symbol: 'w-14 h-14', text: 'text-4xl', tagline: 'text-xs', gap: 'gap-3.5' },
  }[size];

  const content = (
    <div className={`inline-flex items-center ${sizeMap.gap} select-none ${className}`}>
      {/* Symbol */}
      {variant !== 'wordmark' && (
        <div
          className={`${sizeMap.symbol} shrink-0 rounded-md bg-zinc-950 dark:bg-zinc-900 border border-zinc-800 dark:border-zinc-700 flex items-center justify-center relative overflow-hidden shadow-sm`}
          aria-hidden="true"
        >
          {/* Stylized T with Crimson Chevron */}
          <svg viewBox="0 0 48 48" className="w-full h-full" fill="none">
            <path d="M21 16H27V38H21V16Z" fill="#FFFFFF" />
            <path d="M11 16H21V22H11V16Z" fill="#FFFFFF" />
            <path d="M27 16H37V22H27V16Z" fill="#FFFFFF" />
            <path d="M25 10L37 10L32 16L20 16L25 10Z" fill="#E11D48" />
          </svg>
        </div>
      )}

      {/* Wordmark */}
      {variant !== 'symbol' && (
        <div className="flex flex-col justify-center leading-none">
          <span
            className={`${sizeMap.text} font-black tracking-tight uppercase font-sans ${
              tone === 'light' ? 'text-white' : 'text-zinc-950 dark:text-white'
            }`}
          >
            Trend<span className="text-rose-600 dark:text-rose-500">line</span>
          </span>
          {variant === 'full' && showTagline && (
            <span
              className={`${sizeMap.tagline} font-bold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase mt-0.5`}
            >
              Entertainment &amp; Trends
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        onClick={onClick}
        className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
        aria-label="Trendline Home"
      >
        {content}
      </Link>
    );
  }

  return content;
}
