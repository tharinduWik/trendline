'use client';

import { useState, type ReactNode } from 'react';
import type { PublicTaxonomy } from '@/lib/public-api';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { SearchModal } from './SearchModal';

export function PublicSiteShell({
  categories,
  children,
}: {
  categories: PublicTaxonomy[];
  children: ReactNode;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <div className="min-h-screen flex flex-col bg-[#fbfbf9] dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50">
      <SiteHeader categories={categories} onSearchOpen={() => setSearchOpen(true)} />
      {children}
      <SiteFooter categories={categories} />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
