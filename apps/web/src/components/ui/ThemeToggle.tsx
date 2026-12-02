'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export interface ThemeToggleProps {
  variant?: 'default' | 'overlay';
  className?: string;
}

export function ThemeToggle({ variant = 'default', className = '' }: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    const sync = () => {
      const stored = localStorage.getItem('trendline-theme');
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const dark = stored ? stored === 'dark' : prefersDark;
      document.documentElement.classList.toggle('dark', dark);
      setIsDark(dark);
    };

    sync();
    window.addEventListener('trendline-theme-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('trendline-theme-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('trendline-theme', next ? 'dark' : 'light');
    window.dispatchEvent(new Event('trendline-theme-change'));
  };

  const buttonClasses =
    variant === 'overlay'
      ? 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/15 text-white shadow-sm backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 motion-reduce:transition-none'
      : 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white/80 text-zinc-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 motion-reduce:transition-none';

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Toggle color theme"
        className={`${buttonClasses} ${className}`}
      >
        <span className="w-4 h-4 block" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`${buttonClasses} ${className}`}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] text-amber-400 transition-transform duration-200 motion-reduce:transition-none" />
      ) : (
        <Moon
          className={`h-[18px] w-[18px] transition-transform duration-200 motion-reduce:transition-none ${variant === 'overlay' ? 'text-white' : 'text-zinc-700 dark:text-zinc-200'}`}
        />
      )}
    </button>
  );
}
