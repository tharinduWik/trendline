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
      ? 'p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500'
      : 'p-2 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500';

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
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400" />
      ) : (
        <Moon
          className={`w-4 h-4 ${variant === 'overlay' ? 'text-white' : 'text-zinc-700'}`}
        />
      )}
    </button>
  );
}
