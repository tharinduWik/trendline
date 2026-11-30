import { notFound } from 'next/navigation';
import { ArticleArchive } from '@/components/editorial/ArticleArchive';
import {
  publicApiFetch,
  PublicApiError,
  type PublicArticleCard,
  type PublicTaxonomy,
} from '@/lib/public-api';

export const dynamic = 'force-dynamic';

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  try {
    const [archive, categories] = await Promise.all([
      publicApiFetch<{ tag: { name: string; slug: string }; articles: PublicArticleCard[] }>(
        `/tags/${slug}?page=${page}&limit=12`,
      ),
      publicApiFetch<PublicTaxonomy[]>('/categories'),
    ]);
    return (
      <ArticleArchive
        eyebrow="Topic"
        title={archive.data.tag.name.replace(/\b\w/g, letter => letter.toUpperCase())}
        description="Published Trendline coverage associated with this editorial tag."
        articles={archive.data.articles}
        categories={categories.data}
        pagination={archive.pagination}
        basePath={`/tag/${slug}`}
      />
    );
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    throw error;
  }
}
