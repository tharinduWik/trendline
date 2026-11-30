import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { LockKeyhole } from 'lucide-react';
import { PublicSiteShell } from '@/components/editorial/PublicSiteShell';
import { ImageFallback } from '@/components/editorial/ImageFallback';
import { BookmarkButton } from '@/components/editorial/BookmarkButton';
import { ShareButton } from '@/components/editorial/ShareButton';
import { NewsletterCTA } from '@/components/editorial/NewsletterCTA';
import { AdPlaceholder } from '@/components/editorial/AdPlaceholder';
import { ArticleCard } from '@/components/editorial/ArticleCard';
import { ReadingProgress } from '@/components/editorial/ReadingProgress';
import { ArticleSwipeFeed } from '@/components/editorial/ArticleSwipeFeed';
import { ArticleBackButton } from '@/components/editorial/ArticleBackButton';
import {
  publicApiFetch,
  PublicApiError,
  formatPublishedDate,
  type PublicArticleCard,
  type PublicArticleDetail,
  type HomeData,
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
    const { data } = await publicApiFetch<PublicArticleDetail>(`/articles/${slug}`);
    return {
      title: data.seo.metaTitle || `${data.title} | Trendline`,
      description: data.seo.metaDescription || data.excerpt || data.summary,
      alternates: { canonical: data.seo.canonicalUrl || `/articles/${data.slug}` },
      openGraph: {
        type: 'article',
        title: data.title,
        description: data.excerpt || data.summary,
        publishedTime: data.publishedAt,
        modifiedTime: data.updatedAt,
        images: data.heroImage
          ? [
              {
                url: data.heroImage.url,
                width: data.heroImage.width,
                height: data.heroImage.height,
                alt: data.heroImage.altText,
              },
            ]
          : [],
      },
      twitter: {
        card: 'summary_large_image',
        title: data.title,
        description: data.excerpt || data.summary,
        images: data.heroImage ? [data.heroImage.url] : [],
      },
    };
  } catch {
    return { title: 'Article | Trendline' };
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const requestHeaders = await headers();
  const cookie = requestHeaders.get('cookie') || undefined;
  try {
    const [articleResponse, categoriesResponse, relatedResponse, homeResponse] = await Promise.all([
      publicApiFetch<PublicArticleDetail>(`/articles/${slug}`, { cookie }),
      publicApiFetch<PublicTaxonomy[]>('/categories'),
      publicApiFetch<PublicArticleCard[]>(`/articles/${slug}/related`),
      publicApiFetch<HomeData>('/home', { cookie }),
    ]);
    const article = articleResponse.data;
    const swipeStories = Array.from(
      new Map(
        [...relatedResponse.data, ...homeResponse.data.latest, ...homeResponse.data.featured]
          .filter(item => item.id !== article.id)
          .map(item => [item.id, item]),
      ).values(),
    ).slice(0, 5);
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.excerpt || article.summary,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      author: {
        '@type': 'Person',
        name: article.author.name,
        url: `/author/${article.author.slug}`,
      },
      publisher: { '@type': 'Organization', name: 'Trendline' },
      mainEntityOfPage: `/articles/${article.slug}`,
      ...(article.heroImage ? { image: [article.heroImage.url] } : {}),
      isAccessibleForFree: !article.isPremium,
    };

    return (
      <PublicSiteShell categories={categoriesResponse.data} headerVariant="minimal">
        <ReadingProgress />
        <main className="flex-1 pb-14">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
          />
          <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mx-auto w-full max-w-7xl px-4 pb-9 pt-6 sm:pb-12 sm:pt-8">
              <div className="mb-7 flex items-center justify-between gap-4">
                <ArticleBackButton />
                {article.category && (
                  <Link
                    href={`/category/${article.category.slug}`}
                    className="text-sm font-semibold text-zinc-500 hover:text-rose-600"
                  >
                    {article.category.name}
                  </Link>
                )}
              </div>
              <header className="max-w-4xl space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
                  {article.category?.name || 'Entertainment'}
                  {article.isPremium && (
                    <span className="rounded bg-amber-100 px-2 py-1 text-amber-800">
                      Trendline Plus
                    </span>
                  )}
                </div>
                <h1 className="font-headline text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
                  {article.title}
                </h1>
                {article.subtitle && (
                  <p className="text-xl leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {article.subtitle}
                  </p>
                )}
                <p className="text-lg font-medium leading-relaxed text-zinc-700 dark:text-zinc-200">
                  {article.summary}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4 border-y border-zinc-200 py-4 dark:border-zinc-800">
                  <div className="text-sm text-zinc-600 dark:text-zinc-300">
                    By{' '}
                    <Link
                      href={`/author/${article.author.slug}`}
                      className="font-bold text-zinc-950 hover:text-rose-600 dark:text-white"
                    >
                      {article.author.name}
                    </Link>
                    <span aria-hidden="true"> · </span>
                    <time dateTime={article.publishedAt}>
                      {formatPublishedDate(article.publishedAt)}
                    </time>
                    {article.updatedAt && (
                      <span> · Updated {formatPublishedDate(article.updatedAt)}</span>
                    )}
                    <span> · {article.readTimeMinutes} min read</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <BookmarkButton articleId={article.id} />
                    <ShareButton slug={article.slug} title={article.title} />
                  </div>
                </div>
              </header>
            </div>
          </div>

          <div className="mx-auto w-full max-w-7xl px-4 pt-7 sm:pt-10">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              <article className="min-w-0 lg:col-span-8">
                <div className="mb-8">
                  <ImageFallback
                    src={article.heroImage?.url}
                    alt={article.heroImage?.altText || article.title}
                    width={article.heroImage?.width}
                    height={article.heroImage?.height}
                    focalPoint={article.heroImage?.focalPoint}
                    caption={article.heroImage?.caption}
                    attribution={article.heroImage?.attribution}
                    priority
                    aspectRatio="16/9"
                  />
                </div>

                {article.correctionNotice && (
                  <aside className="mb-6 rounded border-l-4 border-rose-600 bg-rose-50 p-4 text-sm text-rose-950 dark:bg-rose-950/30 dark:text-rose-100">
                    <strong>Correction notice:</strong> {article.correctionNotice}
                  </aside>
                )}

                <div className="mx-auto max-w-[46rem]">
                  {article.isPaywalled ? (
                    <section className="rounded-lg border border-amber-300 bg-amber-50 p-8 text-center dark:border-amber-800 dark:bg-amber-950/20">
                      <LockKeyhole className="mx-auto h-8 w-8 text-amber-600" />
                      <h2 className="mt-3 font-headline text-2xl font-bold">
                        Trendline Plus preview
                      </h2>
                      <p className="mx-auto mt-3 max-w-xl text-base text-zinc-700 dark:text-zinc-200">
                        {article.excerpt || article.summary}
                      </p>
                      <Link
                        href="/plus"
                        className="mt-5 inline-block rounded bg-amber-600 px-5 py-3 font-bold text-white"
                      >
                        View demo membership information
                      </Link>
                    </section>
                  ) : article.bodyHtml ? (
                    <div
                      className="article-body editorial-dropcap"
                      dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
                    />
                  ) : (
                    <p className="text-zinc-600">The published article body is unavailable.</p>
                  )}

                  {!article.isPaywalled && <AdPlaceholder format="billboard" />}

                  {article.sources.length > 0 && (
                    <section className="mt-10 border-t border-zinc-300 pt-6 dark:border-zinc-700">
                      <h2 className="font-headline text-2xl font-bold">Sources</h2>
                      <ul className="mt-3 space-y-2 text-sm">
                        {article.sources.map(source => (
                          <li key={`${source.url}-${source.title}`}>
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-rose-600 hover:underline"
                            >
                              {source.title}
                            </a>{' '}
                            <span className="text-zinc-500">— {source.publisher}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <div className="mt-8 flex flex-wrap gap-2">
                    {article.tags.map(tag => (
                      <Link
                        key={tag}
                        href={`/tag/${tag.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        className="rounded-full border border-zinc-300 px-3 py-1 text-sm hover:border-rose-600 hover:text-rose-600 dark:border-zinc-700"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                  {article.celebrities.length > 0 && (
                    <div className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">
                      Related people:{' '}
                      {article.celebrities.map((celebrity, index) => (
                        <span key={celebrity.id}>
                          {index > 0 && ', '}
                          <Link
                            href={`/celebrity/${celebrity.slug}`}
                            className="font-semibold hover:text-rose-600"
                          >
                            {celebrity.name}
                          </Link>
                        </span>
                      ))}
                    </div>
                  )}
                  <NewsletterCTA source="article" />
                </div>
              </article>

              <aside className="space-y-6 lg:col-span-4 lg:pt-1">
                <div className="lg:sticky lg:top-32">
                  <div className="border-b-2 border-zinc-950 pb-2 dark:border-white">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-600">
                      Continue reading
                    </p>
                    <h2 className="mt-1 font-headline text-2xl font-bold">Related stories</h2>
                  </div>
                  {relatedResponse.data.length > 0 ? (
                    relatedResponse.data.map(item => (
                      <ArticleCard key={item.id} article={item} variant="compact" />
                    ))
                  ) : (
                    <p className="text-sm text-zinc-500">
                      No related published stories are available yet.
                    </p>
                  )}
                  <AdPlaceholder format="rectangle" />
                </div>
              </aside>
            </div>
          </div>
          <ArticleSwipeFeed articles={swipeStories} />
        </main>
      </PublicSiteShell>
    );
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    throw error;
  }
}
