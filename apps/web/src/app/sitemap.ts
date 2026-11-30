import type { MetadataRoute } from 'next';
import { publicApiFetch, type PublicArticleCard, type PublicTaxonomy } from '@/lib/public-api';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.APP_ENV !== 'production' || process.env.DEMO_MODE === 'true') return [];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return [];
  const [articles, categories] = await Promise.all([
    publicApiFetch<PublicArticleCard[]>('/articles?limit=50'),
    publicApiFetch<PublicTaxonomy[]>('/categories'),
  ]);
  return [
    { url: siteUrl, changeFrequency: 'hourly', priority: 1 },
    ...categories.data.map(category => ({
      url: `${siteUrl}/category/${category.slug}`,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...articles.data.map(article => ({
      url: `${siteUrl}/articles/${article.slug}`,
      lastModified: new Date(article.updatedAt || article.publishedAt),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
  ];
}
