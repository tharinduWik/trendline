import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArticleArchive } from '@/components/editorial/ArticleArchive';
import {
  publicApiFetch,
  PublicApiError,
  type PublicArticleCard,
  type PublicTaxonomy,
} from '@/lib/public-api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { data } = await publicApiFetch<{
      celebrity: PublicTaxonomy;
      articles: PublicArticleCard[];
    }>(`/celebrities/${slug}?limit=1`);
    return {
      title: `${data.celebrity.name} News | Trendline`,
      description: data.celebrity.description,
      alternates: { canonical: `/celebrity/${slug}` },
    };
  } catch {
    return { title: 'Celebrity News | Trendline' };
  }
}

export default async function CelebrityPage({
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
      publicApiFetch<{ celebrity: PublicTaxonomy; articles: PublicArticleCard[] }>(
        `/celebrities/${slug}?page=${page}&limit=12`,
      ),
      publicApiFetch<PublicTaxonomy[]>('/categories'),
    ]);
    return (
      <ArticleArchive
        eyebrow="Celebrity profile"
        title={archive.data.celebrity.name}
        description={
          archive.data.celebrity.description ||
          'Approved public profile metadata and related published coverage.'
        }
        articles={archive.data.articles}
        categories={categories.data}
        pagination={archive.pagination}
        basePath={`/celebrity/${slug}`}
        profileImage={archive.data.celebrity.image}
      />
    );
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    throw error;
  }
}
