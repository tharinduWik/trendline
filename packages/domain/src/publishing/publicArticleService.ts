import mongoose, { type PipelineStage } from 'mongoose';
import {
  ArticlePresentation,
  ArticleVersion,
  Category,
  Celebrity,
  MediaAsset,
  Tag,
  User,
} from '@trendline/database';
import { getServerEnv } from '@trendline/config/server';
import { sanitizeAndRenderTiptap } from '../editorial/tiptapSanitizer.js';

export interface PublicArticleQuery {
  page?: number;
  limit?: number;
  categorySlug?: string;
  celebritySlug?: string;
  tag?: string;
  authorSlug?: string;
  search?: string;
  featuredOnly?: boolean;
}

export interface PublicImageDto {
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

export interface PublicTaxonomyDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: PublicImageDto;
}

export interface PublicAuthorDto {
  id: string;
  name: string;
  slug: string;
  bio?: string;
  image?: string;
}

export interface PublicArticleCardDto {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  summary: string;
  excerpt?: string;
  category: PublicTaxonomyDto | null;
  celebrities: PublicTaxonomyDto[];
  tags: string[];
  author: PublicAuthorDto;
  heroImage: PublicImageDto | null;
  isPremium: boolean;
  isFeatured: boolean;
  readTimeMinutes: number;
  publishedAt: string;
  updatedAt?: string;
}

export interface PublicArticleDetailDto extends PublicArticleCardDto {
  bodyHtml?: string;
  bodyJson?: Record<string, unknown>;
  sources: Array<{ title: string; url: string; publisher: string; publishedAt?: string }>;
  seo: { metaTitle?: string; metaDescription?: string; canonicalUrl?: string };
  isPaywalled: boolean;
  correctionNotice?: string;
  inlineMedia: PublicImageDto[];
}

interface SnapshotAggregate {
  articleId: mongoose.Types.ObjectId;
  versionNumber: number;
  title: string;
  subtitle?: string;
  slug: string;
  summary: string;
  excerpt?: string;
  bodyJson?: Record<string, unknown>;
  bodyHtml?: string;
  categoryId: mongoose.Types.ObjectId;
  celebrityIds: mongoose.Types.ObjectId[];
  tags: string[];
  heroImageId?: mongoose.Types.ObjectId;
  inlineMediaIds: mongoose.Types.ObjectId[];
  sources: Array<Record<string, unknown>>;
  seo?: Record<string, unknown>;
  isPremium: boolean;
  isFeatured: boolean;
  authorId: string;
  createdAt: Date;
  master: {
    publishedAt: Date;
    lastCorrectedAt?: Date;
    correctionNote?: string;
    readTimeMinutes: number;
    isDemo: boolean;
  };
}

interface EnrichmentMaps {
  categories: Map<string, PublicTaxonomyDto>;
  celebrities: Map<string, PublicTaxonomyDto>;
  images: Map<string, PublicImageDto>;
  authors: Map<string, PublicAuthorDto>;
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'author';

export class PublicArticleService {
  private readonly maxLimit = 50;

  private publicationMatch(): Record<string, unknown> {
    const env = getServerEnv();
    return {
      'master.status': 'PUBLISHED',
      ...(env.APP_ENV === 'production' ? { 'master.isDemo': false } : {}),
    };
  }

  private async resolveSnapshotFilters(params: PublicArticleQuery) {
    const match: Record<string, unknown> = {};
    let notFound = false;

    if (params.categorySlug) {
      const category = await Category.findOne({
        slug: params.categorySlug.toLowerCase(),
        isActive: true,
      })
        .select('_id')
        .lean();
      if (!category) notFound = true;
      else match.categoryId = category._id;
    }

    if (params.celebritySlug) {
      const celebrity = await Celebrity.findOne({
        slug: params.celebritySlug.toLowerCase(),
        isActive: true,
      })
        .select('_id')
        .lean();
      if (!celebrity) notFound = true;
      else match.celebrityIds = celebrity._id;
    }

    if (params.tag) {
      const normalizedTag = params.tag.toLowerCase();
      const tag = await Tag.findOne({ slug: normalizedTag }).select('name slug').lean();
      match.tags = tag ? { $in: [tag.slug.toLowerCase(), tag.name.toLowerCase()] } : normalizedTag;
    }

    if (params.authorSlug) {
      const author = await this.getPublicAuthorBySlug(params.authorSlug);
      if (!author) notFound = true;
      else match.authorId = author.id;
    }

    if (params.featuredOnly) match.isFeatured = true;
    return { match, notFound };
  }

  private buildPipeline(
    snapshotMatch: Record<string, unknown>,
    page: number,
    limit: number,
    search?: string,
  ): PipelineStage[] {
    const pipeline: PipelineStage[] = [];
    if (search) pipeline.push({ $match: { $text: { $search: search } } });
    if (Object.keys(snapshotMatch).length > 0) pipeline.push({ $match: snapshotMatch });
    pipeline.push({
      $match: {
        $or: [
          { bodyHtml: { $type: 'string', $regex: /\S/ } },
          { 'bodyJson.content.0': { $exists: true } },
        ],
      },
    });

    pipeline.push(
      {
        $lookup: {
          from: 'articles',
          let: { articleId: '$articleId', snapshotVersion: '$versionNumber' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$_id', '$$articleId'] },
                    { $eq: ['$publishedVersion', '$$snapshotVersion'] },
                  ],
                },
              },
            },
            {
              $project: {
                status: 1,
                publishedAt: 1,
                lastCorrectedAt: 1,
                correctionNote: 1,
                readTimeMinutes: 1,
                isDemo: 1,
              },
            },
          ],
          as: 'master',
        },
      },
      { $unwind: '$master' },
      { $match: this.publicationMatch() },
      { $sort: { 'master.publishedAt': -1, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          total: [{ $count: 'value' }],
        },
      },
    );
    return pipeline;
  }

  private async enrichSnapshots(snapshots: SnapshotAggregate[]): Promise<EnrichmentMaps> {
    const categoryIds = [
      ...new Set(snapshots.map(item => item.categoryId?.toString()).filter(Boolean)),
    ];
    const celebrityIds = [
      ...new Set(snapshots.flatMap(item => item.celebrityIds || []).map(id => id.toString())),
    ];
    const mediaIds = [
      ...new Set(
        snapshots
          .flatMap(item => [item.heroImageId, ...(item.inlineMediaIds || [])])
          .filter((id): id is mongoose.Types.ObjectId => Boolean(id))
          .map(id => id.toString()),
      ),
    ];
    const authorIds = [...new Set(snapshots.map(item => item.authorId))];

    const [categories, celebrities, images, authors] = await Promise.all([
      Category.find({ _id: { $in: categoryIds }, isActive: true })
        .select('name slug description')
        .lean(),
      Celebrity.find({ _id: { $in: celebrityIds }, isActive: true })
        .select('name slug bio')
        .lean(),
      MediaAsset.find({
        _id: { $in: mediaIds },
        status: 'approved',
        libraryVisibility: 'public_library',
        rightsVerificationStatus: 'verified',
        processingStatus: 'completed',
        $or: [
          { licenseExpirationDate: { $exists: false } },
          { licenseExpirationDate: { $gt: new Date() } },
        ],
        publicUrl: { $type: 'string' },
      })
        .select(
          'publicUrl altText caption attribution photographer optimizedDimensions aspectRatio focalPoint blurDataUrl',
        )
        .lean(),
      User.find({ _id: { $in: authorIds.filter(id => mongoose.Types.ObjectId.isValid(id)) } })
        .select('name bio image')
        .lean(),
    ]);

    return {
      categories: new Map(
        categories.map(category => [
          category._id.toString(),
          {
            id: category._id.toString(),
            name: category.name,
            slug: category.slug,
            description: category.description,
          },
        ]),
      ),
      celebrities: new Map(
        celebrities.map(celebrity => [
          celebrity._id.toString(),
          {
            id: celebrity._id.toString(),
            name: celebrity.name,
            slug: celebrity.slug,
            description: celebrity.bio,
          },
        ]),
      ),
      images: new Map(
        images.map(image => [
          image._id.toString(),
          {
            url: image.publicUrl as string,
            altText: image.altText,
            caption: image.caption,
            attribution: image.attribution,
            photographer: image.photographer,
            width: image.optimizedDimensions.width,
            height: image.optimizedDimensions.height,
            aspectRatio: image.aspectRatio,
            focalPoint: image.focalPoint,
            blurDataUrl: image.blurDataUrl,
          },
        ]),
      ),
      authors: new Map(
        authors.map(author => [
          author._id.toString(),
          {
            id: author._id.toString(),
            name: author.name,
            slug: slugify(author.name),
            bio: author.bio,
            image: author.image,
          },
        ]),
      ),
    };
  }

  private toCard(snapshot: SnapshotAggregate, maps: EnrichmentMaps): PublicArticleCardDto {
    return {
      id: snapshot.articleId.toString(),
      slug: snapshot.slug,
      title: snapshot.title,
      subtitle: snapshot.subtitle,
      summary: snapshot.summary,
      excerpt: snapshot.excerpt,
      category: maps.categories.get(snapshot.categoryId?.toString()) || null,
      celebrities: (snapshot.celebrityIds || [])
        .map(id => maps.celebrities.get(id.toString()))
        .filter((item): item is PublicTaxonomyDto => Boolean(item)),
      tags: snapshot.tags || [],
      author: maps.authors.get(snapshot.authorId) || {
        id: snapshot.authorId,
        name: 'Trendline Editorial Desk',
        slug: 'trendline-editorial-desk',
      },
      heroImage: snapshot.heroImageId
        ? maps.images.get(snapshot.heroImageId.toString()) || null
        : null,
      isPremium: snapshot.isPremium,
      isFeatured: snapshot.isFeatured,
      readTimeMinutes: Math.max(1, snapshot.master.readTimeMinutes || 1),
      publishedAt: snapshot.master.publishedAt.toISOString(),
      updatedAt: snapshot.master.lastCorrectedAt?.toISOString(),
    };
  }

  public async listPublishedArticles(params: PublicArticleQuery = {}) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(this.maxLimit, Math.max(1, params.limit || 12));
    const search = params.search?.trim().slice(0, 80);
    const { match, notFound } = await this.resolveSnapshotFilters(params);
    if (notFound) {
      return { items: [], pagination: { page, limit, total: 0, totalPages: 0 } };
    }

    const [result] = await ArticleVersion.aggregate<{
      items: SnapshotAggregate[];
      total: Array<{ value: number }>;
    }>(this.buildPipeline(match, page, limit, search));
    const snapshots = result?.items || [];
    const maps = await this.enrichSnapshots(snapshots);
    const total = result?.total[0]?.value || 0;

    return {
      items: snapshots.map(snapshot => this.toCard(snapshot, maps)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  public async searchPublishedArticles(query: string, page = 1, limit = 12) {
    const normalizedQuery = query.trim().slice(0, 80);
    const primary = await this.listPublishedArticles({
      search: normalizedQuery,
      page,
      limit,
    });
    if (!normalizedQuery || page > 1) return primary;

    const [celebrities, category] = await Promise.all([
      Celebrity.find({ $text: { $search: normalizedQuery }, isActive: true })
        .select('slug')
        .limit(3)
        .lean(),
      Category.findOne({ slug: slugify(normalizedQuery), isActive: true })
        .select('slug')
        .lean(),
    ]);
    const discoveryLists = await Promise.all([
      ...celebrities.map(celebrity =>
        this.listPublishedArticles({ celebritySlug: celebrity.slug, limit }),
      ),
      ...(category ? [this.listPublishedArticles({ categorySlug: category.slug, limit })] : []),
    ]);
    const merged = new Map(primary.items.map(item => [item.id, item]));
    for (const result of discoveryLists) {
      for (const item of result.items) merged.set(item.id, item);
    }
    const items = [...merged.values()].slice(0, limit);
    return {
      items,
      pagination: {
        page,
        limit,
        total: Math.max(primary.pagination.total, items.length),
        totalPages: Math.max(primary.pagination.totalPages, items.length > 0 ? 1 : 0),
      },
    };
  }

  public async getPublishedArticleBySlug(
    slug: string,
    entitledUser = false,
  ): Promise<PublicArticleDetailDto | null> {
    const [result] = await ArticleVersion.aggregate<{
      items: SnapshotAggregate[];
      total: Array<{ value: number }>;
    }>(this.buildPipeline({ slug: slug.toLowerCase().trim() }, 1, 1));
    const snapshot = result?.items[0];
    if (!snapshot) return null;

    const maps = await this.enrichSnapshots([snapshot]);
    const card = this.toCard(snapshot, maps);
    const isPaywalled = snapshot.isPremium && !entitledUser;
    const renderedBody = snapshot.bodyJson
      ? sanitizeAndRenderTiptap(snapshot.bodyJson).html
      : snapshot.bodyHtml;
    const sources = (snapshot.sources || []).map(source => ({
      title: String(source.title || ''),
      url: String(source.url || ''),
      publisher: String(source.publisher || ''),
      ...(source.publishedAt
        ? { publishedAt: new Date(String(source.publishedAt)).toISOString() }
        : {}),
    }));

    return {
      ...card,
      ...(isPaywalled ? {} : { bodyHtml: renderedBody, bodyJson: snapshot.bodyJson }),
      sources,
      seo: {
        metaTitle: typeof snapshot.seo?.metaTitle === 'string' ? snapshot.seo.metaTitle : undefined,
        metaDescription:
          typeof snapshot.seo?.metaDescription === 'string'
            ? snapshot.seo.metaDescription
            : undefined,
        canonicalUrl:
          typeof snapshot.seo?.canonicalUrl === 'string' ? snapshot.seo.canonicalUrl : undefined,
      },
      isPaywalled,
      correctionNotice: snapshot.master.correctionNote,
      inlineMedia: (snapshot.inlineMediaIds || [])
        .map(id => maps.images.get(id.toString()))
        .filter((item): item is PublicImageDto => Boolean(item)),
    };
  }

  public async getPublicCategories(): Promise<PublicTaxonomyDto[]> {
    const categories = await Category.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .select('name slug description')
      .lean();
    return categories.map(category => ({
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
      description: category.description,
    }));
  }

  public async getPublicCategory(slug: string): Promise<PublicTaxonomyDto | null> {
    const category = await Category.findOne({ slug: slug.toLowerCase(), isActive: true })
      .select('name slug description')
      .lean();
    return category
      ? {
          id: category._id.toString(),
          name: category.name,
          slug: category.slug,
          description: category.description,
        }
      : null;
  }

  public async getPublicCelebrity(slug: string): Promise<PublicTaxonomyDto | null> {
    const celebrity = await Celebrity.findOne({ slug: slug.toLowerCase(), isActive: true })
      .select('name slug bio headshotMediaId')
      .lean();
    if (!celebrity) return null;
    const image = celebrity.headshotMediaId
      ? await MediaAsset.findOne({
          _id: celebrity.headshotMediaId,
          bucket: 'media-assets',
          status: 'approved',
          libraryVisibility: 'public_library',
          rightsVerificationStatus: 'verified',
          processingStatus: 'completed',
          $or: [
            { licenseExpirationDate: { $exists: false } },
            { licenseExpirationDate: { $gt: new Date() } },
          ],
          publicUrl: { $type: 'string' },
        })
          .select(
            'publicUrl altText caption attribution photographer optimizedDimensions aspectRatio focalPoint blurDataUrl',
          )
          .lean()
      : null;
    return {
      id: celebrity._id.toString(),
      name: celebrity.name,
      slug: celebrity.slug,
      description: celebrity.bio,
      ...(image
        ? {
            image: {
              url: image.publicUrl as string,
              altText: image.altText,
              caption: image.caption,
              attribution: image.attribution,
              photographer: image.photographer,
              width: image.optimizedDimensions.width,
              height: image.optimizedDimensions.height,
              aspectRatio: image.aspectRatio,
              focalPoint: image.focalPoint,
              blurDataUrl: image.blurDataUrl,
            },
          }
        : {}),
    };
  }

  public async getPublicAuthorBySlug(slug: string): Promise<PublicAuthorDto | null> {
    const publishedAuthors = await ArticleVersion.aggregate<Array<{ _id: string }>[number]>([
      {
        $lookup: {
          from: 'articles',
          let: { articleId: '$articleId', snapshotVersion: '$versionNumber' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$_id', '$$articleId'] },
                    { $eq: ['$publishedVersion', '$$snapshotVersion'] },
                  ],
                },
              },
            },
            { $project: { status: 1, isDemo: 1 } },
          ],
          as: 'master',
        },
      },
      { $unwind: '$master' },
      { $match: this.publicationMatch() },
      { $group: { _id: '$authorId' } },
    ]);
    const validIds = publishedAuthors
      .map(item => item._id)
      .filter(id => mongoose.Types.ObjectId.isValid(id));
    const authors = await User.find({ _id: { $in: validIds } })
      .select('name bio image')
      .limit(200)
      .lean();
    const author = authors.find(candidate => slugify(candidate.name) === slug.toLowerCase());
    return author
      ? {
          id: author._id.toString(),
          name: author.name,
          slug: slugify(author.name),
          bio: author.bio,
          image: author.image,
        }
      : null;
  }

  public async getRelatedArticles(slug: string, limit = 4) {
    const article = await this.getPublishedArticleBySlug(slug, false);
    if (!article) return [];
    const presentation = await ArticlePresentation.findOne({ articleId: article.id })
      .select('relatedArticleIds')
      .lean();
    const explicit = await this.getPublishedArticleCardsByIds(
      (presentation?.relatedArticleIds || []).map(id => id.toString()),
    );
    const discovery = await Promise.all([
      ...(article.category
        ? [
            this.listPublishedArticles({
              categorySlug: article.category.slug,
              limit: Math.min(10, limit + 2),
            }),
          ]
        : []),
      ...article.celebrities.slice(0, 3).map(celebrity =>
        this.listPublishedArticles({
          celebritySlug: celebrity.slug,
          limit: Math.min(8, limit + 1),
        }),
      ),
      ...article.tags
        .slice(0, 3)
        .map(tag => this.listPublishedArticles({ tag, limit: Math.min(8, limit + 1) })),
    ]);
    const related = new Map<string, PublicArticleCardDto>();
    for (const item of explicit) related.set(item.id, item);
    for (const result of discovery) {
      for (const item of result.items) related.set(item.id, item);
    }
    related.delete(article.id);
    return [...related.values()].slice(0, limit);
  }

  public async getPublishedArticleCardsByIds(articleIds: string[]) {
    const ids = articleIds
      .filter(id => mongoose.Types.ObjectId.isValid(id))
      .slice(0, this.maxLimit)
      .map(id => new mongoose.Types.ObjectId(id));
    if (ids.length === 0) return [];

    const [result] = await ArticleVersion.aggregate<{
      items: SnapshotAggregate[];
      total: Array<{ value: number }>;
    }>(this.buildPipeline({ articleId: { $in: ids } }, 1, ids.length));
    const snapshots = result?.items || [];
    const maps = await this.enrichSnapshots(snapshots);
    const cards = snapshots.map(snapshot => this.toCard(snapshot, maps));
    const order = new Map(articleIds.map((id, index) => [id, index]));
    return cards.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }

  public async getHomepageData() {
    const [latest, snapshotFeatured, categories, placements] = await Promise.all([
      this.listPublishedArticles({ page: 1, limit: 50 }),
      this.listPublishedArticles({ page: 1, limit: 6, featuredOnly: true }),
      this.getPublicCategories(),
      ArticlePresentation.find()
        .select('articleId homepageVisible featureRank breakingRank trendingRank')
        .lean(),
    ]);
    const hiddenIds = new Set(
      placements.filter(item => !item.homepageVisible).map(item => item.articleId.toString()),
    );
    const visibleLatest = latest.items.filter(item => !hiddenIds.has(item.id));
    const rankedIds = (field: 'featureRank' | 'breakingRank' | 'trendingRank') =>
      placements
        .filter(item => item.homepageVisible && typeof item[field] === 'number')
        .sort((a, b) => (a[field] || 100) - (b[field] || 100))
        .map(item => item.articleId.toString());
    const featureIds = rankedIds('featureRank');
    const breakingIds = rankedIds('breakingRank');
    const trendingIds = rankedIds('trendingRank');
    const presented = await this.getPublishedArticleCardsByIds([
      ...featureIds,
      ...breakingIds,
      ...trendingIds,
    ]);
    const presentedById = new Map(presented.map(item => [item.id, item]));
    const cardsFor = (ids: string[]) =>
      ids
        .map(id => presentedById.get(id))
        .filter((item): item is PublicArticleCardDto => Boolean(item));
    const explicitlyFeatured = cardsFor(featureIds);
    const featuredItems = (
      explicitlyFeatured.length > 0
        ? explicitlyFeatured
        : snapshotFeatured.items.length > 0
          ? snapshotFeatured.items.filter(item => !hiddenIds.has(item.id))
          : visibleLatest.slice(0, 3)
    ).slice(0, 6);
    const breaking = cardsFor(breakingIds).slice(0, 5);
    const explicitTrending = cardsFor(trendingIds).slice(0, 5);
    const editorialSelections =
      explicitTrending.length > 0 ? explicitTrending : featuredItems.slice(0, 5);
    return {
      breaking,
      featured: featuredItems,
      latest: visibleLatest.slice(0, 24),
      editorialSelections,
      premiumStories: visibleLatest.filter(item => item.isPremium).slice(0, 4),
      categories,
      categorySections: categories
        .map(category => ({
          category,
          articles: visibleLatest.filter(item => item.category?.slug === category.slug).slice(0, 4),
        }))
        .filter(section => section.articles.length > 0),
      pagination: { ...latest.pagination, total: visibleLatest.length },
      selectionDisclosure:
        explicitlyFeatured.length > 0 || explicitTrending.length > 0
          ? 'Selected and ordered by Trendline editors; no popularity ranking is implied.'
          : snapshotFeatured.items.length > 0
            ? 'Selected from approved featured-story flags.'
            : 'Latest published stories shown because no editorial feature selection is active.',
    };
  }
}
