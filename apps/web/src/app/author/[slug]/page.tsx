import { notFound } from 'next/navigation';
import type { PublicAuthor, PublicArticleCard, PublicTaxonomy } from '@/lib/public-api';
import { publicApiFetch, PublicApiError } from '@/lib/public-api';
import { ArticleArchive } from '@/components/editorial/ArticleArchive';

export const dynamic = 'force-dynamic';

export default async function AuthorPage({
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
      publicApiFetch<{ author: PublicAuthor; articles: PublicArticleCard[] }>(
        `/authors/${slug}?page=${page}&limit=12`,
      ),
      publicApiFetch<PublicTaxonomy[]>('/categories'),
    ]);
    return (
      <ArticleArchive
        eyebrow="Author"
        title={archive.data.author.name}
        description={archive.data.author.bio || 'Published work from this Trendline contributor.'}
        articles={archive.data.articles}
        categories={categories.data}
        pagination={archive.pagination}
        basePath={`/author/${slug}`}
      />
    );
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    throw error;
  }
}
