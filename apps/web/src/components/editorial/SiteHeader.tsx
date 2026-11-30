'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  LayoutGrid,
  Mail,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import type { PublicTaxonomy } from '@/lib/public-api';
import { useSession } from '@/lib/auth-client';

export interface SiteHeaderProps {
  onSearchOpen?: () => void;
  categories?: PublicTaxonomy[];
  variant?: 'feed' | 'default' | 'minimal';
  activeFeedTab?: 'for-you' | 'latest';
  onFeedTabChange?: (tab: 'for-you' | 'latest') => void;
  onNavigateAway?: () => void;
}

export function SiteHeader({
  onSearchOpen,
  categories = [],
  variant = 'default',
  activeFeedTab = 'for-you',
  onFeedTabChange,
  onNavigateAway,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const tabTouchStartRef = useRef<number | null>(null);

  const isFeed = variant === 'feed';
  const isInnerPage = pathname !== '/';

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      const hasSameOriginReferrer =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin);
      if (window.history.length > 1 && hasSameOriginReferrer) {
        router.back();
        return;
      }
    }
    router.push('/');
  };

  const iconButtonClass = isFeed
    ? 'p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500'
    : 'p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200/70 dark:border-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500';

  const accountHref = session?.user ? '/account' : '/login';
  const accountLabel = session?.user ? 'Account' : 'Sign in';

  return (
    <header
      className={
        isFeed
          ? 'fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/85 via-black/45 to-transparent text-white px-4 pb-3 pt-3.5 sm:px-6 pointer-events-none transition-colors duration-200'
          : 'sticky top-0 z-40 w-full bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100 px-4 py-3 sm:px-6 transition-colors duration-200'
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4">
        {/* Left: Back arrow on inner pages + BrandLogo */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 min-w-0">
          {isInnerPage && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className={iconButtonClass}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <BrandLogo
            variant="compact"
            size="sm"
            tone={isFeed ? 'light' : 'auto'}
            onClick={() => onNavigateAway?.()}
          />
        </div>

        {/* Right: Compact Categories Menu + ThemeToggle + Search + Subscribe + Account */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 shrink-0"
        >
          {/* Compact Categories Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Browse categories and sections"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                isFeed
                  ? 'bg-white/15 hover:bg-white/25 backdrop-blur-md text-white'
                  : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200/70 dark:border-zinc-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Categories</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Categories menu"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xl py-2 z-50"
              >
                <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                  Sections
                </div>
                <div className="max-h-64 overflow-y-auto px-1.5 space-y-0.5">
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateAway?.();
                    }}
                    className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                      pathname === '/'
                        ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <span>Home Feed</span>
                    <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                  </Link>
                  {categories.map(category => {
                    const href = `/category/${category.slug}`;
                    const active = pathname === href;
                    return (
                      <Link
                        key={category.id}
                        href={href}
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigateAway?.();
                        }}
                        className={`block rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 font-semibold'
                            : 'hover:bg-zinc-100 dark:hover:bg-zinc-900'
                        }`}
                      >
                        {category.name}
                      </Link>
                    );
                  })}
                </div>

                <div className="my-1.5 border-t border-zinc-100 dark:border-zinc-800" />
                <div className="px-1.5 space-y-0.5">
                  <Link
                    href="/saved"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateAway?.();
                    }}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                    <span>Saved Stories</span>
                  </Link>
                  <Link
                    href="/newsletters"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateAway?.();
                    }}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                    <span>Newsletters</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <ThemeToggle variant={isFeed ? 'overlay' : 'default'} />

          {/* Search */}
          {onSearchOpen ? (
            <button
              type="button"
              onClick={onSearchOpen}
              aria-label="Search stories"
              className={iconButtonClass}
            >
              <Search className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/search"
              onClick={() => onNavigateAway?.()}
              aria-label="Search stories"
              className={iconButtonClass}
            >
              <Search className="w-4 h-4" />
            </Link>
          )}

          {/* Subscribe */}
          <Link
            href="/plus"
            onClick={() => onNavigateAway?.()}
            className="px-3 sm:px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            Subscribe
          </Link>

          {/* Account */}
          <Link
            href={accountHref}
            onClick={() => onNavigateAway?.()}
            aria-label={accountLabel}
            className="p-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <User className="w-4 h-4" />
          </Link>
        </nav>
      </div>

      {/* Feed Tabs (For You / Latest) — shown ONLY on the feed view */}
      {isFeed && onFeedTabChange && (
        <div
          className="pointer-events-auto mx-auto mt-2.5 flex max-w-6xl items-center justify-center sm:justify-start"
          onTouchStart={event => {
            tabTouchStartRef.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={event => {
            const start = tabTouchStartRef.current;
            const end = event.changedTouches[0]?.clientX;
            if (start !== null && end !== undefined && Math.abs(end - start) > 48) {
              onFeedTabChange(end < start ? 'latest' : 'for-you');
            }
            tabTouchStartRef.current = null;
          }}
        >
          <div
            className="inline-flex rounded-full bg-black/35 p-1 backdrop-blur-md border border-white/10"
            role="tablist"
            aria-label="Story feed"
          >
            {[
              ['for-you', 'For You'],
              ['latest', 'Latest'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={activeFeedTab === value}
                onClick={() => onFeedTabChange(value as 'for-you' | 'latest')}
                className={`rounded-full px-4 py-1 text-xs sm:text-sm font-bold transition-all ${
                  activeFeedTab === value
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
    </header>
  );
}
