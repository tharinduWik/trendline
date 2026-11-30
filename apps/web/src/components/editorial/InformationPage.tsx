import type { ReactNode } from 'react';
import type { PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from './PublicSiteShell';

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
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
          Trendline information
        </p>
        <h1 className="mt-2 font-headline text-4xl font-bold sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">{intro}</p>
        <div className="article-body mt-8">{children}</div>
      </main>
    </PublicSiteShell>
  );
}
