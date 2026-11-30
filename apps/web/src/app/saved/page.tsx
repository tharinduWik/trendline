import type { Metadata } from 'next';
import { publicApiFetch, type PublicTaxonomy } from '@/lib/public-api';
import { SavedArticles } from '@/components/editorial/SavedArticles';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Saved Stories | Trendline',
  robots: { index: false, follow: false },
};

export default async function SavedPage() {
  const categories = await publicApiFetch<PublicTaxonomy[]>('/categories').catch(() => ({
    data: [],
  }));
  return <SavedArticles categories={categories.data} />;
}
