import { publicApiFetch, type PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from '@/components/editorial/PublicSiteShell';
import { NewsletterCTA } from '@/components/editorial/NewsletterCTA';
export const dynamic = 'force-dynamic';
export default async function NewslettersPage() {
  const categories = await publicApiFetch<PublicTaxonomy[]>('/categories').catch(() => ({
    data: [],
  }));
  return (
    <PublicSiteShell categories={categories.data}>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <h1 className="font-headline text-5xl font-bold">Trendline newsletters</h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-300">
          Save your interest in a future editorial briefing. Delivery is disabled during
          development.
        </p>
        <NewsletterCTA source="footer" />
      </main>
    </PublicSiteShell>
  );
}
