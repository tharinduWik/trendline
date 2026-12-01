export interface PublicImage {
  url: string;
  altText: string;
  caption?: string;
  attribution: string;
  photographer?: string;
  width: number;
  height: number;
  aspectRatio: number;
  focalPoint: { x: number; y: number };
  blurDataUrl?: string;
}

export interface PublicTaxonomy {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: PublicImage;
}

export interface PublicAuthor {
  id: string;
  name: string;
  slug: string;
  bio?: string;
  image?: string;
}

export interface PublicArticleCard {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  summary: string;
  excerpt?: string;
  category: PublicTaxonomy | null;
  celebrities: PublicTaxonomy[];
  tags: string[];
  author: PublicAuthor;
  heroImage: PublicImage | null;
  isPremium: boolean;
  isFeatured: boolean;
  readTimeMinutes: number;
  publishedAt: string;
  updatedAt?: string;
}

export interface PublicArticleDetail extends PublicArticleCard {
  bodyHtml?: string;
  sources: Array<{ title: string; url: string; publisher: string; publishedAt?: string }>;
  seo: { metaTitle?: string; metaDescription?: string; canonicalUrl?: string };
  isPaywalled: boolean;
  correctionNotice?: string;
  inlineMedia: PublicImage[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HomeData {
  breaking: PublicArticleCard[];
  featured: PublicArticleCard[];
  latest: PublicArticleCard[];
  editorialSelections: PublicArticleCard[];
  premiumStories: PublicArticleCard[];
  categories: PublicTaxonomy[];
  categorySections: Array<{ category: PublicTaxonomy; articles: PublicArticleCard[] }>;
  pagination: Pagination;
  selectionDisclosure: string;
}

interface ApiResponse<T> {
  data: T;
  pagination?: Pagination;
}

export class PublicApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const rawServerBaseUrl = process.env.API_INTERNAL_URL?.trim().replace(/\/+$/, '');
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
const serverBaseUrl = rawServerBaseUrl || (isProduction ? '' : 'http://localhost:4000');

export async function publicApiFetch<T>(
  path: string,
  options: { cookie?: string; cache?: RequestCache } = {},
): Promise<ApiResponse<T>> {
  if (!serverBaseUrl) {
    throw new PublicApiError(503, 'API_INTERNAL_URL is not configured.');
  }
  const response = await fetch(`${serverBaseUrl}/api/v1/public${path}`, {
    headers: options.cookie ? { cookie: options.cookie } : undefined,
    cache: options.cache || 'no-store',
  });
  const payload = (await response.json()) as ApiResponse<T> & {
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new PublicApiError(
      response.status,
      payload.error?.message || 'Public API request failed.',
    );
  }
  return payload;
}

export function formatPublishedDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}
