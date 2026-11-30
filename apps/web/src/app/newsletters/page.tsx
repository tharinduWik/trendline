import { publicApiFetch, type PublicTaxonomy } from '@/lib/public-api';
import { PublicSiteShell } from '@/components/editorial/PublicSiteShell';
import { NewsletterCTA } from '@/components/editorial/NewsletterCTA';
import { PublicPageHero } from '@/components/editorial/PublicPageHero';
export const dynamic = 'force-dynamic';
export default async function NewslettersPage() {
  const categories = await publicApiFetch<PublicTaxonomy[]>('/categories').catch(() => ({
    data: [],
  }));
  return (
    <PublicSiteShell categories={categories.data}>
      <PublicPageHero
        eyebrow="The Morning Trendline"
        title="A smarter entertainment briefing"
        description="Save your interest in a future editorial briefing. Delivery is disabled during development."
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:py-14">
        <NewsletterCTA source="footer" />
      </main>
    </PublicSiteShell>
  );
}
