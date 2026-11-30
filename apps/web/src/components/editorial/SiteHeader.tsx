'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, Bookmark, Menu, X, ArrowUpRight, UserCircle } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';
import type { PublicTaxonomy } from '@/lib/public-api';
import { useSession } from '@/lib/auth-client';

export interface SiteHeaderProps {
  onSearchOpen?: () => void;
  categories?: PublicTaxonomy[];
}

export function SiteHeader({ onSearchOpen, categories = [] }: SiteHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: session } = useSession();

  const navCategories = [
    { name: 'Latest', href: '/' },
    ...categories.map(category => ({
      name: category.name,
      href: `/category/${category.slug}`,
    })),
    { name: 'Trendline Plus', href: '/plus', isGold: true },
  ];

  return (
    <header className="w-full bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-40 transition-colors">
      {/* 1. Top Utility Bar */}
      <div className="border-b border-zinc-100 dark:border-zinc-900 text-[11px] py-1.5 px-4 bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              United States Edition
            </span>
            <span className="hidden sm:inline-block">Independent editorial publishing</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="hover:text-rose-600 transition-colors font-medium flex items-center gap-1"
            >
              <span>Editorial Newsroom</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
            <span>&bull;</span>
            <Link
              href="/plus"
              className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
            >
              Subscribe to Plus
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Main Masthead */}
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-1.5 rounded text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        {/* Center Logo */}
        <div className="flex-1 lg:flex-initial flex justify-center lg:justify-start">
          <BrandLogo variant="full" size="md" />
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={onSearchOpen}
            className="flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            aria-label="Search entertainment news"
          >
            <Search className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden md:inline-block">Search celebrities, topics...</span>
            <kbd className="hidden lg:inline-block ml-2 text-[9px] font-mono px-1.5 py-0.5 bg-zinc-200 dark:bg-zinc-800 rounded text-zinc-500">
              /
            </kbd>
          </button>

          {/* Theme Toggle Button */}
          <ThemeToggle />

          <Link href="/saved">
            <Button variant="ghost" size="icon" aria-label="Saved Bookmarks">
              <Bookmark className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />
            </Button>
          </Link>

          <Link href={session?.user ? '/account' : '/login'}>
            <Button variant="ghost" size="icon" aria-label={session?.user ? 'Account' : 'Sign in'}>
              <UserCircle className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />
            </Button>
          </Link>

          <Link href="/plus">
            <Button variant="crimson" size="sm" className="hidden sm:inline-flex">
              Trendline Plus
            </Button>
          </Link>
        </div>
      </div>

      {/* 3. Primary Horizontal Category Navigation */}
      <nav
        className="hidden lg:block border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
        aria-label="Category Navigation"
      >
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <ul className="flex items-center gap-1 overflow-x-auto py-1.5 no-scrollbar">
            {navCategories.map(cat => (
              <li key={cat.name}>
                <Link
                  href={cat.href}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-colors whitespace-nowrap block ${
                    cat.isGold
                      ? 'text-amber-600 dark:text-amber-400 font-extrabold hover:bg-amber-50 dark:hover:bg-amber-950/40'
                      : 'text-zinc-800 dark:text-zinc-200 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>

          <span className="text-[11px] font-mono text-zinc-400 shrink-0 pl-4">
            Human-reviewed stories
          </span>
        </div>
      </nav>

      {/* 4. Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3 animate-in slide-in-from-top-2 duration-150">
          <div className="space-y-1">
            {navCategories.map(cat => (
              <Link
                key={cat.name}
                href={cat.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2 px-3 text-sm font-bold uppercase tracking-wide rounded ${
                  cat.isGold
                    ? 'text-amber-600 font-extrabold bg-amber-50 dark:bg-amber-950/30'
                    : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-900 flex flex-col gap-2">
            <div className="flex items-center justify-between py-2 px-3 rounded bg-zinc-100 dark:bg-zinc-900">
              <span className="text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
                Theme
              </span>
              <ThemeToggle />
            </div>

            <Link href="/plus" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="crimson" className="w-full">
                Subscribe to Trendline Plus
              </Button>
            </Link>
            <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="outline" className="w-full">
                Editorial Newsroom
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
