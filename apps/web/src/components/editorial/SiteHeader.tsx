'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Menu, Search, UserCircle, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '../brand/BrandLogo';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';
import type { PublicTaxonomy } from '@/lib/public-api';
import { useSession } from '@/lib/auth-client';

export interface SiteHeaderProps {
  onSearchOpen?: () => void;
  categories?: PublicTaxonomy[];
  variant?: 'default' | 'minimal' | 'overlay' | 'feed';
  backHref?: string;
  children?: ReactNode;
  activeFeedTab?: 'for-you' | 'latest';
  onFeedTabChange?: (tab: 'for-you' | 'latest') => void;
  onNavigateAway?: () => void;
}

/** The single public masthead. Categories stay in a compact menu, never a scroll rail. */
export function SiteHeader({
  onSearchOpen,
  categories = [],
  variant = 'default',
  backHref,
  children,
  activeFeedTab,
  onFeedTabChange,
  onNavigateAway,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();
  const overlay = variant === 'overlay' || variant === 'feed';
  const navCategories = [
    { name: 'Latest', href: '/' },
    ...categories.map(category => ({ name: category.name, href: `/category/${category.slug}` })),
  ];
  const controlTone = overlay
    ? 'bg-white/15 text-white hover:bg-white/25'
    : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900';

  return (
    <header
      className={`${overlay ? 'absolute inset-x-0 top-0' : 'sticky top-0'} z-40 w-full transition-colors ${
        overlay
          ? 'bg-gradient-to-b from-black/85 via-black/45 to-transparent text-white'
          : 'border-b border-zinc-200 bg-white/95 text-zinc-950 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-50'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Go back"
            className={`rounded-md p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${controlTone}`}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen(open => !open)}
            aria-label="Browse categories"
            aria-expanded={menuOpen}
            className={`rounded-md p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${controlTone}`}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        )}

        <div className="shrink-0">
          <BrandLogo variant="full" size="md" />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSearchOpen ?? (() => router.push('/search'))}
            className={`rounded-md p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${controlTone}`}
            aria-label="Search entertainment news"
          >
            <Search className="h-5 w-5" />
          </button>
          <ThemeToggle variant={overlay ? 'overlay' : undefined} />
          <Link
            href={session?.user ? '/account' : '/login'}
            onClick={onNavigateAway}
            className="hidden sm:block"
            aria-label="Account"
          >
            <UserCircle
              className={`h-5 w-5 ${overlay ? 'text-white' : 'text-zinc-700 dark:text-zinc-200'}`}
            />
          </Link>
          <Link href="/plus" onClick={onNavigateAway}>
            <Button variant="crimson" size="sm" className="whitespace-nowrap">
              <span className="sm:hidden">Plus</span>
              <span className="hidden sm:inline">Subscribe</span>
            </Button>
          </Link>
        </div>
      </div>

      {children}

      {variant === 'feed' && activeFeedTab && onFeedTabChange && (
        <div className="mx-auto flex max-w-7xl px-4 pb-3 sm:px-6">
          <div
            className="flex rounded-full bg-black/30 p-1 backdrop-blur-md"
            role="tablist"
            aria-label="Story feed"
          >
            {(
              [
                ['for-you', 'For You'],
                ['latest', 'Latest'],
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeFeedTab === tab}
                onClick={() => onFeedTabChange(tab)}
                className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                  activeFeedTab === tab
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {menuOpen && (
        <nav
          aria-label="Browse categories"
          className={`border-t px-4 py-3 sm:px-6 ${
            overlay
              ? 'border-white/15 bg-zinc-950/95'
              : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950'
          }`}
        >
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {navCategories.map(category => (
              <li key={category.name}>
                <Link
                  href={category.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    overlay
                      ? 'bg-white/10 text-white hover:bg-white/20'
                      : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
