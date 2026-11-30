import React from 'react';

export interface AdPlaceholderProps {
  format?: 'leaderboard' | 'rectangle' | 'billboard' | 'halfpage' | 'mobile-banner';
  className?: string;
  showDisclosure?: boolean;
}

export function AdPlaceholder({
  format = 'rectangle',
  className = '',
  showDisclosure = true,
}: AdPlaceholderProps) {
  // Common IAB ad unit dimensions to prevent Cumulative Layout Shift (CLS)
  const formatMap = {
    leaderboard: {
      width: 'w-full max-w-[728px]',
      height: 'min-h-[90px]',
      label: '728 × 90 Leaderboard',
    },
    rectangle: {
      width: 'w-full max-w-[300px]',
      height: 'min-h-[250px]',
      label: '300 × 250 Medium Rectangle',
    },
    billboard: {
      width: 'w-full max-w-[970px]',
      height: 'min-h-[250px]',
      label: '970 × 250 Billboard',
    },
    halfpage: {
      width: 'w-full max-w-[300px]',
      height: 'min-h-[600px]',
      label: '300 × 600 Half Page',
    },
    'mobile-banner': {
      width: 'w-full max-w-[320px]',
      height: 'min-h-[50px]',
      label: '320 × 50 Mobile Banner',
    },
  }[format];

  return (
    <div
      className={`mx-auto flex flex-col items-center justify-center my-6 select-none ${className}`}
    >
      {showDisclosure && (
        <span className="text-[9px] font-bold tracking-widest text-zinc-400 dark:text-zinc-500 uppercase mb-1">
          Advertisement — Demo Placement
        </span>
      )}
      <div
        className={`${formatMap.width} ${formatMap.height} bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col items-center justify-center p-4 text-center relative overflow-hidden`}
        aria-label="Advertisement Placeholder"
      >
        <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
          {formatMap.label}
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-1">
          AdSense Ready Zone
        </span>
        <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[8px] font-mono text-zinc-500">
          Ad Slot
        </div>
      </div>
    </div>
  );
}
