import type { Metadata } from 'next';
import { ArticleArchive } from '@/components/editorial/ArticleArchive';
import { publicApiFetch, type PublicArticleCard, type PublicTaxonomy } from '@/lib/public-api';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Search | Trendline',
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const query = await searchParams;
  const q = (query.q || '').trim().slice(0, 80);
  const page = Math.max(1, Number(query.page) || 1);
  const categoriesResponse = await publicApiFetch<PublicTaxonomy[]>('/categories');
  if (q.length < 2) {
    return (
      <ArticleArchive
        eyebrow="Search"
        title="Search published stories"
        description="Use the search control in the masthead to find headlines, excerpts, tags, categories and celebrity coverage."
        articles={[]}
        categories={categoriesResponse.data}
        basePath="/search"
        searchQuery={q}
      />
    );
  }
  const results = await publicApiFetch<PublicArticleCard[]>(
    `/search?q=${encodeURIComponent(q)}&page=${page}&limit=12`,
  );
  return (
    <ArticleArchive
      eyebrow="Search results"
      title={`Results for “${q}”`}
      description={`${results.pagination?.total || 0} eligible published stories found.`}
      articles={results.data}
      categories={categoriesResponse.data}
      pagination={results.pagination}
      basePath={`/search?q=${encodeURIComponent(q)}&`}
      searchQuery={q}
    />
  );
}
