import { PublicSiteShell } from '@/components/editorial/PublicSiteShell';
import { PublicPageHero } from '@/components/editorial/PublicPageHero';
import { PlusPlans } from '@/components/editorial/PlusPlans';
import { publicApiFetch, type PublicTaxonomy } from '@/lib/public-api';

export const dynamic = 'force-dynamic';

export default async function PlusPage() {
  const categories = await publicApiFetch<PublicTaxonomy[]>('/categories').catch(() => ({
    data: [],
  }));

  return (
    <PublicSiteShell categories={categories.data}>
      <main className="flex-1">
        <PublicPageHero
          eyebrow="Membership"
          title="Choose your Trendline plan"
          description="Compare Free ($0) and Trendline Plus ($1/month), and select the reading features you want."
        />

        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <PlusPlans />

          <div className="mt-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 p-5 text-xs text-zinc-600 dark:text-zinc-400 space-y-1.5">
            <p className="font-semibold text-zinc-800 dark:text-zinc-200">
              Demo &amp; entitlement scope
            </p>
            <p>
              Premium stories expose only their headline, approved image, metadata, and public
              excerpt until the API validates a qualifying entitlement. Trendline does not collect
              card details or activate live Stripe/PayPal billing in this phase.
            </p>
          </div>
        </div>
      </main>
    </PublicSiteShell>
  );
}
