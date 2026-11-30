import React from 'react';
import Link from 'next/link';
import { Crown } from 'lucide-react';
import { Button } from '../ui/Button';

export function PremiumBanner() {
  return (
    <div className="w-full bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-800/80 rounded-lg p-5 sm:p-6 my-6 flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <Crown className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-base font-bold font-headline text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
            <span>Unlock Trendline Plus</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-black uppercase">
              Demo
            </span>
          </h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed max-w-xl">
            Preview the future Trendline Plus experience. Payment processing is disabled; premium
            access is available only through server-validated demo entitlements in non-production
            environments.
          </p>
        </div>
      </div>

      <Link href="/plus" className="shrink-0 w-full md:w-auto">
        <Button variant="gold" size="md" className="w-full md:w-auto font-bold">
          Learn about Plus
        </Button>
      </Link>
    </div>
  );
}
