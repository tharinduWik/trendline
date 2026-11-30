import type { ReactNode } from 'react';
import type { PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';
import { PublicPageHero } from './PublicPageHero';

export function InformationPage({
  title,
  intro,
  categories,
  children,
}: {
  title: string;
  intro: string;
  categories: PublicTaxonomy[];
  children: ReactNode;
}) {
  return (
    <PublicSiteShell categories={categories}>
      <PublicPageHero eyebrow="Trendline information" title={title} description={intro} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:py-14">
        <div className="article-body mt-0 rounded-xl border border-zinc-200 bg-white px-5 py-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:px-8 sm:py-10">
          {children}
        </div>
      </main>
    </PublicSiteShell>
  );
}
