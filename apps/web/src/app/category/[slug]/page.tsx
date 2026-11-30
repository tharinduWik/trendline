import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleArchive } from '@/components/editorial/ArticleArchive';
import {
  publicApiFetch,
  PublicApiError,
  type PublicArticleCard,
  type PublicTaxonomy,
} from '@/lib/public-api';

export const dynamic = 'force-dynamic';

async function load(slug: string, page: number) {
  const [archive, categories] = await Promise.all([
    publicApiFetch<{ category: PublicTaxonomy; articles: PublicArticleCard[] }>(
      `/categories/${slug}?page=${page}&limit=12`,
    ),
    publicApiFetch<PublicTaxonomy[]>('/categories'),
  ]);
  return { archive, categories: categories.data };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { data } = await publicApiFetch<{
      category: PublicTaxonomy;
      articles: PublicArticleCard[];
    }>(`/categories/${slug}?limit=1`);
    return {
      title: `${data.category.name} | Trendline`,
      description: data.category.description,
      alternates: { canonical: `/category/${slug}` },
    };
  } catch {
    return { title: 'Category | Trendline' };
  }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const page = Math.max(1, Number(query.page) || 1);
  try {
    const { archive, categories } = await load(slug, page);
    return (
      <ArticleArchive
        eyebrow="Coverage"
        title={archive.data.category.name}
        description={archive.data.category.description}
        articles={archive.data.articles}
        categories={categories}
        pagination={archive.pagination}
        basePath={`/category/${slug}`}
        discoveryMode
      />
    );
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    throw error;
  }
}
