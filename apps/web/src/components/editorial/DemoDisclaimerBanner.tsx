'use client';

import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

export function DemoDisclaimerBanner() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <aside
      role="region"
      aria-label="Demonstration System Notice"
      className="w-full bg-amber-500/10 dark:bg-amber-500/15 border-b border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert
            className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <p className="font-sans font-semibold tracking-tight text-[11px] sm:text-xs">
            <span className="font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-600 text-white text-[9px] mr-1.5">
              Demonstration Prototype
            </span>
            All articles, celebrity likenesses, and entertainment headlines shown are fictional mock
            records designed solely for design system evaluation.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded px-1"
            aria-expanded={isExpanded}
            aria-controls="demo-notice-details"
          >
            <span>{isExpanded ? 'Hide Isolation Policy' : 'Safety & Architecture Policy'}</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          id="demo-notice-details"
          className="max-w-7xl mx-auto px-4 pb-3 pt-1 text-[11px] text-amber-900/90 dark:text-amber-300/90 border-t border-amber-500/20 grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Zero Fabricated Real News:</strong> Trendline never publishes hallucinated
              celebrity statements or unverified paparazzi claims to production readers.
            </p>
          </div>
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Zero Live Advertising/Billing:</strong> All banner containers are non-tracking
              IAB placeholders. Stripe and AdSense remain strictly disabled.
            </p>
          </div>
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Search Engine Isolation:</strong> All prototype routes transmit{' '}
              <code>noindex, nofollow</code> headers and robots directives.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
