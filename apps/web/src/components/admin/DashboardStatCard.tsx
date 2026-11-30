import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface DashboardStatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaDirection?: 'up' | 'down' | 'neutral';
  helperText?: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'crimson' | 'gold' | 'emerald';
}

export function DashboardStatCard({
  label,
  value,
  delta,
  deltaDirection = 'up',
  helperText,
  icon,
  accent = 'default',
}: DashboardStatCardProps) {
  const accentBorder = {
    default: 'border-zinc-200 dark:border-zinc-800',
    crimson: 'border-rose-300 dark:border-rose-900/60',
    gold: 'border-amber-300 dark:border-amber-900/60',
    emerald: 'border-emerald-300 dark:border-emerald-900/60',
  }[accent];

  return (
    <div
      className={`p-5 rounded-lg bg-white dark:bg-zinc-900 border ${accentBorder} shadow-sm space-y-2`}
    >
      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-medium">
        <span className="uppercase tracking-wider font-mono text-[11px]">{label}</span>
        {icon && <span className="text-zinc-400 dark:text-zinc-500">{icon}</span>}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-black font-sans text-zinc-950 dark:text-zinc-50 tracking-tight">
          {value}
        </span>
        {delta && (
          <span
            className={`text-xs font-bold inline-flex items-center gap-0.5 ${
              deltaDirection === 'up'
                ? 'text-emerald-600 dark:text-emerald-400'
                : deltaDirection === 'down'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-500'
            }`}
          >
            {deltaDirection === 'up' && <TrendingUp className="w-3.5 h-3.5" />}
            {deltaDirection === 'down' && <TrendingDown className="w-3.5 h-3.5" />}
            {delta}
          </span>
        )}
      </div>

      {helperText && (
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-tight">{helperText}</p>
      )}
    </div>
  );
}
