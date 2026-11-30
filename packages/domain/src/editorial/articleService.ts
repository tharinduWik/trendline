import mongoose from 'mongoose';
import {
  Article,
  ArticleVersion,
  EditorialReview,
  Category,
  User,
  AuditLog,
  type IArticleSource,
} from '@trendline/database';
import { ARTICLE_STATUS, CREATION_METHOD, USER_ROLE } from '@trendline/shared';
import { sanitizeAndRenderTiptap } from './tiptapSanitizer.js';
import {
  type EditorialActor,
  type CreateArticleInput,
  type UpdateDraftInput,
  type ReviewChecklistInput,
  type ArticleListFilter,
  ConcurrencyConflictError,
  WorkflowTransitionError,
  EditorialAuthorizationError,
} from './types.js';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class ArticleService {
  /**
   * Generates a unique slug for an article
   */
  async generateUniqueSlug(baseTitle: string, excludeId?: string): Promise<string> {
    let slug = slugify(baseTitle);
    if (!slug) slug = 'untitled-article';

    let uniqueSlug = slug;
    let counter = 1;

    while (true) {
      const query: Record<string, any> = { slug: uniqueSlug };
      if (excludeId) {
        query._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
      }
      const existing = await Article.findOne(query).select('_id').lean();
      if (!existing) break;
      uniqueSlug = `${slug}-${counter}`;
      counter++;
    }

    return uniqueSlug;
  }

  /**
   * Create a new manual article
   */
  async createArticle(input: CreateArticleInput, actor: EditorialActor) {
    // 1. Verify category exists and is active
    const category = await Category.findById(input.categoryId);
    if (!category || !category.isActive) {
      throw new Error('Invalid or inactive category selected');
    }

    // 2. Generate unique slug
    const slug = input.slug
      ? await this.generateUniqueSlug(input.slug)
      : await this.generateUniqueSlug(input.title);

    // 3. Process Tiptap body
    let bodyHtml = '';
    let bodyText = '';
    let readTimeMinutes = 1;

    if (input.bodyJson) {
      const result = sanitizeAndRenderTiptap(input.bodyJson);
      bodyHtml = result.html;
      bodyText = result.plainText;
      readTimeMinutes = result.readTimeMinutes;
    }

    // 4. Map sources
    const sources: IArticleSource[] = (input.sources || []).map(s => ({
      title: s.title,
      url: s.url,
      publisher: s.publisher,
      publishedAt: s.publishedAt ? new Date(s.publishedAt) : undefined,
      accessedAt: new Date(),
      notes: s.notes,
      verificationStatus: 'unverified',
    }));

    // 5. Create Article document
    const celebrityObjectIds = (input.celebrityIds || [])
      .filter(id => mongoose.Types.ObjectId.isValid(id))
      .map(id => new mongoose.Types.ObjectId(id));

    const article = new Article({
      title: input.title.trim(),
      subtitle: input.subtitle?.trim(),
      slug,
      summary: input.summary.trim(),
      excerpt: input.excerpt?.trim(),
      creationMethod: CREATION_METHOD.MANUAL,
      bodyJson: input.bodyJson,
      bodyHtml,
      bodyText,
      status: ARTICLE_STATUS.DRAFT,
      isFeatured: Boolean(input.isFeatured),
      isPremium: Boolean(input.isPremium),
      readTimeMinutes,
      categoryId: new mongoose.Types.ObjectId(input.categoryId),
      celebrityIds: celebrityObjectIds,
      heroImageId:
        input.heroImageId && mongoose.Types.ObjectId.isValid(input.heroImageId)
          ? new mongoose.Types.ObjectId(input.heroImageId)
          : undefined,
      tags: (input.tags || []).map(t => t.trim().toLowerCase()),
      authorId: actor.id,
      sources,
      seo: input.seo,
      version: 1,
      viewCount: 0,
      isDemo: false,
    });

    await article.save();

    // 6. Create initial Version snapshot (90-day TTL for drafts)
    const draftExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    const versionRecord = new ArticleVersion({
      articleId: article._id,
      versionNumber: 1,
      title: article.title,
      subtitle: article.subtitle,
      slug: article.slug,
      summary: article.summary,
      excerpt: article.excerpt,
      bodyJson: article.bodyJson,
      bodyHtml: article.bodyHtml,
      bodyText: article.bodyText,
      categoryId: article.categoryId,
      celebrityIds: article.celebrityIds,
      heroImageId: article.heroImageId,
      tags: article.tags,
      sources: article.sources,
      seo: article.seo,
      isPremium: article.isPremium,
      isFeatured: article.isFeatured,
      authorId: actor.id,
      editedBy: actor.id,
      changeType: 'save',
      changeNote: 'Initial draft creation',
      expiresAt: draftExpiresAt,
    });

    await versionRecord.save();

    // 7. Audit log
    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.create',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: { title: article.title, slug: article.slug, version: 1 },
    });

    return article;
  }

  /**
   * Update draft with optimistic concurrency check
   */
  async updateDraft(
    articleId: string,
    input: UpdateDraftInput,
    expectedVersion: number,
    actor: EditorialActor,
  ) {
    const article = await Article.findById(articleId);
    if (!article) {
      throw new Error('Article not found');
    }

    // Concurrency check
    if (article.version !== expectedVersion) {
      throw new ConcurrencyConflictError(
        `Concurrency conflict: article is at version ${article.version}, but client expected version ${expectedVersion}`,
        expectedVersion,
        article.version,
      );
    }

    // Ownership check for Writers
    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError('Writers can only modify their own articles');
    }

    // Process category if changed
    if (input.categoryId && input.categoryId !== article.categoryId.toString()) {
      const category = await Category.findById(input.categoryId);
      if (!category || !category.isActive) {
        throw new Error('Invalid or inactive category selected');
      }
      article.categoryId = new mongoose.Types.ObjectId(input.categoryId);
    }

    // Process slug if changed
    if (input.slug && input.slug !== article.slug) {
      article.slug = await this.generateUniqueSlug(input.slug, article._id.toString());
    }

    // Update basic fields
    if (input.title !== undefined) article.title = input.title.trim();
    if (input.subtitle !== undefined) article.subtitle = input.subtitle?.trim();
    if (input.summary !== undefined) article.summary = input.summary.trim();
    if (input.excerpt !== undefined) article.excerpt = input.excerpt?.trim();
    if (input.isFeatured !== undefined) article.isFeatured = Boolean(input.isFeatured);
    if (input.isPremium !== undefined) article.isPremium = Boolean(input.isPremium);
    if (input.tags !== undefined) {
      article.tags = input.tags.map(t => t.trim().toLowerCase());
    }
    if (input.celebrityIds !== undefined) {
      article.celebrityIds = input.celebrityIds
        .filter(id => mongoose.Types.ObjectId.isValid(id))
        .map(id => new mongoose.Types.ObjectId(id));
    }
    if (input.heroImageId !== undefined) {
      article.heroImageId =
        input.heroImageId && mongoose.Types.ObjectId.isValid(input.heroImageId)
          ? new mongoose.Types.ObjectId(input.heroImageId)
          : undefined;
    }
    if (input.inlineMediaIds !== undefined) {
      article.inlineMediaIds = input.inlineMediaIds
        .filter(id => mongoose.Types.ObjectId.isValid(id))
        .map(id => new mongoose.Types.ObjectId(id));
    }
    if (input.seo !== undefined) {
      article.seo = input.seo;
    }
    if (input.sources !== undefined) {
      article.sources = input.sources.map(s => ({
        title: s.title,
        url: s.url,
        publisher: s.publisher,
        publishedAt: s.publishedAt ? new Date(s.publishedAt) : undefined,
        accessedAt: new Date(),
        notes: s.notes,
        verificationStatus: 'unverified',
      }));
    }

    // Process Tiptap JSON body
    if (input.bodyJson !== undefined) {
      article.bodyJson = input.bodyJson;
      const result = sanitizeAndRenderTiptap(input.bodyJson);
      article.bodyHtml = result.html;
      article.bodyText = result.plainText;
      article.readTimeMinutes = result.readTimeMinutes;
    }

    // Increment version counter
    article.version += 1;

    // Invalidate approval if article was approved and edited
    if (article.status === ARTICLE_STATUS.APPROVED) {
      article.status = ARTICLE_STATUS.DRAFT;
    }

    await article.save();

    // Create version snapshot
    const draftExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    const versionRecord = new ArticleVersion({
      articleId: article._id,
      versionNumber: article.version,
      title: article.title,
      subtitle: article.subtitle,
      slug: article.slug,
      summary: article.summary,
      excerpt: article.excerpt,
      bodyJson: article.bodyJson,
      bodyHtml: article.bodyHtml,
      bodyText: article.bodyText,
      categoryId: article.categoryId,
      celebrityIds: article.celebrityIds,
      tags: article.tags,
      sources: article.sources,
      seo: article.seo,
      isPremium: article.isPremium,
      isFeatured: article.isFeatured,
      heroImageId: article.heroImageId,
      inlineMediaIds: article.inlineMediaIds,
      authorId: article.authorId,
      editedBy: actor.id,
      changeType: 'save',
      changeNote: input.changeNote || `Draft updated to version ${article.version}`,
      expiresAt: draftExpiresAt,
    });

    await versionRecord.save();

    return article;
  }

  /**
   * Submit an article for editorial review
   */
  async submitForReview(articleId: string, actor: EditorialActor) {
    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError('Writers can only submit their own articles');
    }

    if (
      article.status !== ARTICLE_STATUS.DRAFT &&
      article.status !== ARTICLE_STATUS.CHANGES_REQUIRED
    ) {
      throw new WorkflowTransitionError(
        `Cannot submit article with status ${article.status} for review`,
      );
    }

    article.status = ARTICLE_STATUS.PENDING_REVIEW;
    await article.save();

    // Upsert version record for submission (updates current version snapshot if already saved)
    const draftExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    await ArticleVersion.findOneAndUpdate(
      { articleId: article._id, versionNumber: article.version },
      {
        $set: {
          title: article.title,
          subtitle: article.subtitle,
          slug: article.slug,
          summary: article.summary,
          excerpt: article.excerpt,
          bodyJson: article.bodyJson,
          bodyHtml: article.bodyHtml,
          bodyText: article.bodyText,
          categoryId: article.categoryId,
          celebrityIds: article.celebrityIds,
          tags: article.tags,
          sources: article.sources,
          seo: article.seo,
          isPremium: article.isPremium,
          isFeatured: article.isFeatured,
          heroImageId: article.heroImageId,
          inlineMediaIds: article.inlineMediaIds,
          authorId: article.authorId,
          editedBy: actor.id,
          changeType: 'submit',
          changeNote: 'Submitted for editorial review',
          expiresAt: draftExpiresAt,
        },
      },
      { upsert: true, new: true },
    );

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.submit',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: { status: ARTICLE_STATUS.PENDING_REVIEW, version: article.version },
    });

    return article;
  }

  /**
   * Request changes on an article
   */
  async requestChanges(
    articleId: string,
    notes: string,
    checklist: ReviewChecklistInput,
    actor: EditorialActor,
  ) {
    if (
      !([USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN] as string[]).includes(actor.role)
    ) {
      throw new EditorialAuthorizationError('Only editors or administrators can request changes');
    }

    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found');

    if (article.status !== ARTICLE_STATUS.PENDING_REVIEW) {
      throw new WorkflowTransitionError(
        `Cannot request changes on article with status ${article.status}`,
      );
    }

    // Separation of duties: Reviewer cannot be author (unless super_admin)
    if (article.authorId === actor.id && actor.role !== USER_ROLE.SUPER_ADMIN) {
      throw new EditorialAuthorizationError(
        'Editorial separation of duties: Author cannot review their own article',
      );
    }

    if (!notes || notes.trim().length === 0) {
      throw new Error('Reviewer notes are required when requesting changes');
    }

    article.status = ARTICLE_STATUS.CHANGES_REQUIRED;
    await article.save();

    // Create EditorialReview record
    await EditorialReview.create({
      articleId: article._id,
      reviewedVersion: article.version,
      reviewerId: actor.id,
      decision: 'changes_requested',
      notes: notes.trim(),
      checklist,
    });

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.request_changes',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: {
        status: ARTICLE_STATUS.CHANGES_REQUIRED,
        version: article.version,
        notes: notes.trim(),
      },
    });

    return article;
  }

  /**
   * Approve exact revision of an article
   */
  async approveArticle(
    articleId: string,
    notes: string,
    checklist: ReviewChecklistInput,
    actor: EditorialActor,
  ) {
    if (
      !([USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN] as string[]).includes(actor.role)
    ) {
      throw new EditorialAuthorizationError('Only editors or administrators can approve articles');
    }

    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found');

    if (article.status !== ARTICLE_STATUS.PENDING_REVIEW) {
      throw new WorkflowTransitionError(`Cannot approve article with status ${article.status}`);
    }

    // Separation of duties: Approver cannot be author (unless super_admin)
    if (article.authorId === actor.id && actor.role !== USER_ROLE.SUPER_ADMIN) {
      throw new EditorialAuthorizationError(
        'Editorial separation of duties: Author cannot approve their own article',
      );
    }

    article.status = ARTICLE_STATUS.APPROVED;
    article.approvedVersion = article.version;
    article.approvedBy = actor.id;
    article.approvedAt = new Date();
    await article.save();

    // Mark approved revision with expiresAt: null so it NEVER expires
    await ArticleVersion.updateOne(
      { articleId: article._id, versionNumber: article.version },
      {
        $set: { expiresAt: null, changeType: 'approve', changeNote: notes || 'Revision approved' },
      },
    );

    // Create EditorialReview record
    await EditorialReview.create({
      articleId: article._id,
      reviewedVersion: article.version,
      reviewerId: actor.id,
      decision: 'approved',
      notes: notes?.trim() || 'Approved for publication readiness',
      checklist,
    });

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.approve',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: {
        status: ARTICLE_STATUS.APPROVED,
        approvedVersion: article.version,
      },
    });

    return article;
  }

  /**
   * Restore a historical revision as a new draft revision
   */
  async restoreRevision(articleId: string, versionNumber: number, actor: EditorialActor) {
    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError(
        'Writers can only restore revisions on their own articles',
      );
    }

    const targetVersion = await ArticleVersion.findOne({
      articleId: article._id,
      versionNumber,
    });

    if (!targetVersion) {
      throw new Error(`Revision ${versionNumber} not found for this article`);
    }

    // Increment version
    article.version += 1;
    article.title = targetVersion.title;
    article.subtitle = targetVersion.subtitle;
    article.summary = targetVersion.summary;
    article.excerpt = targetVersion.excerpt;
    article.bodyJson = targetVersion.bodyJson;
    article.bodyHtml = targetVersion.bodyHtml;
    article.bodyText = targetVersion.bodyText;
    article.categoryId = targetVersion.categoryId;
    article.celebrityIds = targetVersion.celebrityIds;
    article.tags = targetVersion.tags;
    article.sources = targetVersion.sources as unknown as IArticleSource[];
    article.seo = targetVersion.seo;
    article.isPremium = targetVersion.isPremium;
    article.isFeatured = targetVersion.isFeatured;

    // Reset status to draft so restored content must be re-reviewed
    article.status = ARTICLE_STATUS.DRAFT;
    await article.save();

    // Create new revision record
    const draftExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    const restoredRecord = new ArticleVersion({
      articleId: article._id,
      versionNumber: article.version,
      title: article.title,
      subtitle: article.subtitle,
      slug: article.slug,
      summary: article.summary,
      excerpt: article.excerpt,
      bodyJson: article.bodyJson,
      bodyHtml: article.bodyHtml,
      bodyText: article.bodyText,
      categoryId: article.categoryId,
      celebrityIds: article.celebrityIds,
      tags: article.tags,
      sources: article.sources,
      seo: article.seo,
      isPremium: article.isPremium,
      isFeatured: article.isFeatured,
      heroImageId: article.heroImageId,
      inlineMediaIds: article.inlineMediaIds,
      authorId: article.authorId,
      editedBy: actor.id,
      changeType: 'restore',
      changeNote: `Restored from version ${versionNumber}`,
      expiresAt: draftExpiresAt,
    });

    await restoredRecord.save();

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.restore_revision',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: {
        restoredFromVersion: versionNumber,
        newVersion: article.version,
      },
    });

    return article;
  }

  /**
   * List articles with filtering, sorting, pagination, and ownership scoping
   */
  async listArticles(
    filters: ArticleListFilter,
    actor: EditorialActor,
  ): Promise<{
    articles: any[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> {
    const query: Record<string, any> = {};

    // Ownership scoping: writers only see their own articles unless searching specifically
    if (actor.role === USER_ROLE.WRITER || filters.mine) {
      query.authorId = actor.id;
    } else if (filters.authorId) {
      query.authorId = filters.authorId;
    }

    if (filters.status) query.status = filters.status;
    if (filters.categoryId) query.categoryId = new mongoose.Types.ObjectId(filters.categoryId);
    if (filters.isPremium !== undefined) query.isPremium = filters.isPremium;
    if (filters.creationMethod) query.creationMethod = filters.creationMethod;

    if (filters.startDate || filters.endDate) {
      query.updatedAt = {};
      if (filters.startDate) query.updatedAt.$gte = filters.startDate;
      if (filters.endDate) query.updatedAt.$lte = filters.endDate;
    }

    if (filters.search) {
      const searchRegex = new RegExp(filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: searchRegex }, { slug: searchRegex }, { summary: searchRegex }];
    }

    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;

    let sort: Record<string, 1 | -1> = { updatedAt: -1 };
    if (filters.sort) {
      if (filters.sort === 'createdAt' || filters.sort === '+createdAt') sort = { createdAt: 1 };
      else if (filters.sort === '-createdAt') sort = { createdAt: -1 };
      else if (filters.sort === 'title') sort = { title: 1 };
      else if (filters.sort === '-title') sort = { title: -1 };
      else if (filters.sort === 'version') sort = { version: -1 };
    }

    const [articles, total] = await Promise.all([
      Article.find(query)
        .populate('categoryId', 'name slug')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Article.countDocuments(query),
    ]);

    // Enhance with author name
    const authorIds = [...new Set(articles.map(a => a.authorId))];
    const authors = await User.find({ _id: { $in: authorIds } })
      .select('_id name email role image')
      .lean();
    const authorMap = new Map(authors.map(u => [u._id.toString(), u]));

    const enrichedArticles = articles.map(a => ({
      ...a,
      author: authorMap.get(a.authorId) || { name: 'Unknown Author', email: '' },
    }));

    return {
      articles: enrichedArticles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get article by ID with authorization check
   */
  async getArticleById(articleId: string, actor: EditorialActor): Promise<any> {
    const article = await Article.findById(articleId)
      .populate('categoryId', 'name slug')
      .populate('celebrityIds', 'name slug primaryNiche')
      .populate(
        'heroImageId',
        'altText attribution caption rightsVerificationStatus focalPoint publicUrl originalDimensions optimizedDimensions originalMimeType optimizedMimeType status r2Keys',
      )
      .lean();

    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError('Writers can only view their own drafts');
    }

    const author = await User.findById(article.authorId).select('name email role image bio').lean();

    return {
      ...article,
      author: author || { name: 'Staff Author', email: '' },
    };
  }

  /**
   * List revisions of an article
   */
  async listRevisions(articleId: string, actor: EditorialActor): Promise<any[]> {
    const article = await Article.findById(articleId).select('authorId').lean();
    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError(
        'Writers can only view revisions of their own articles',
      );
    }

    const revisions = await ArticleVersion.find({
      articleId: new mongoose.Types.ObjectId(articleId),
    })
      .sort({ versionNumber: -1 })
      .lean();

    const editorIds = [...new Set(revisions.map(r => r.editedBy))];
    const editors = await User.find({ _id: { $in: editorIds } })
      .select('_id name email role')
      .lean();
    const editorMap = new Map(editors.map(e => [e._id.toString(), e]));

    return revisions.map(r => ({
      ...r,
      editor: editorMap.get(r.editedBy) || { name: 'Staff Editor' },
    }));
  }

  /**
   * Get single revision
   */
  async getRevision(articleId: string, versionNumber: number, actor: EditorialActor): Promise<any> {
    const article = await Article.findById(articleId).select('authorId').lean();
    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError(
        'Writers can only view revisions of their own articles',
      );
    }

    const revision = await ArticleVersion.findOne({
      articleId: new mongoose.Types.ObjectId(articleId),
      versionNumber,
    }).lean();

    if (!revision) throw new Error(`Revision ${versionNumber} not found`);

    const editor = await User.findById(revision.editedBy).select('name email role').lean();

    return {
      ...revision,
      editor: editor || { name: 'Staff Editor' },
    };
  }

  /**
   * Get reviews of an article
   */
  async getReviews(articleId: string, actor: EditorialActor): Promise<any[]> {
    const article = await Article.findById(articleId).select('authorId').lean();
    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError('Writers can only view reviews of their own articles');
    }

    const reviews = await EditorialReview.find({
      articleId: new mongoose.Types.ObjectId(articleId),
    })
      .sort({ createdAt: -1 })
      .lean();

    const reviewerIds = [...new Set(reviews.map(r => r.reviewerId))];
    const reviewers = await User.find({ _id: { $in: reviewerIds } })
      .select('_id name email role')
      .lean();
    const reviewerMap = new Map(reviewers.map(r => [r._id.toString(), r]));

    return reviews.map(r => ({
      ...r,
      reviewer: reviewerMap.get(r.reviewerId) || { name: 'Staff Reviewer' },
    }));
  }

  /**
   * Get unified editorial timeline
   */
  async getTimeline(articleId: string, actor: EditorialActor) {
    const [revisions, reviews] = await Promise.all([
      this.listRevisions(articleId, actor),
      this.getReviews(articleId, actor),
    ]);

    const events: Array<{
      id: string;
      type: 'revision' | 'review';
      timestamp: Date;
      actorName: string;
      versionNumber: number;
      action: string;
      details?: Record<string, any>;
    }> = [];

    for (const rev of revisions) {
      events.push({
        id: `rev-${rev._id}`,
        type: 'revision',
        timestamp: rev.createdAt,
        actorName: (rev as any).editor?.name || 'Staff Editor',
        versionNumber: rev.versionNumber,
        action: rev.changeType,
        details: { changeNote: rev.changeNote },
      });
    }

    for (const rev of reviews) {
      events.push({
        id: `review-${rev._id}`,
        type: 'review',
        timestamp: rev.createdAt,
        actorName: (rev as any).reviewer?.name || 'Staff Reviewer',
        versionNumber: rev.reviewedVersion,
        action: rev.decision,
        details: { notes: rev.notes, checklist: rev.checklist },
      });
    }

    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return events;
  }

  /**
   * Editorial Dashboard Statistics
   */
  async getEditorialDashboardStats(actor: EditorialActor): Promise<{
    metrics: {
      total: number;
      draft: number;
      pendingReview: number;
      changesRequired: number;
      approved: number;
      published: number;
      myArticles: number;
    };
    recentArticles: any[];
    categoryDistribution: Array<{ name: string; count: number }>;
  }> {
    const baseQuery = actor.role === USER_ROLE.WRITER ? { authorId: actor.id } : {};

    const [
      totalArticles,
      drafts,
      pendingReview,
      changesRequired,
      approved,
      published,
      myArticles,
      recentArticles,
      categoryCounts,
    ] = await Promise.all([
      Article.countDocuments(baseQuery),
      Article.countDocuments({ ...baseQuery, status: ARTICLE_STATUS.DRAFT }),
      Article.countDocuments({ ...baseQuery, status: ARTICLE_STATUS.PENDING_REVIEW }),
      Article.countDocuments({ ...baseQuery, status: ARTICLE_STATUS.CHANGES_REQUIRED }),
      Article.countDocuments({ ...baseQuery, status: ARTICLE_STATUS.APPROVED }),
      Article.countDocuments({ ...baseQuery, status: ARTICLE_STATUS.PUBLISHED }),
      Article.countDocuments({ authorId: actor.id }),
      Article.find(baseQuery)
        .populate('categoryId', 'name')
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
      Article.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$categoryId', count: { $sum: 1 } } },
        { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        { $project: { name: '$category.name', count: 1 } },
      ]),
    ]);

    return {
      metrics: {
        total: totalArticles,
        draft: drafts,
        pendingReview,
        changesRequired,
        approved,
        published,
        myArticles,
      },
      recentArticles,
      categoryDistribution: categoryCounts.map(c => ({
        name: c.name || 'Uncategorized',
        count: c.count,
      })),
    };
  }

  /**
   * Private Article Preview Data
   */
  async getArticlePreview(articleId: string, actor: EditorialActor): Promise<any> {
    const article = await Article.findById(articleId)
      .populate('categoryId', 'name slug')
      .populate('celebrityIds', 'name slug')
      .lean();

    if (!article) throw new Error('Article not found');

    if (actor.role === USER_ROLE.WRITER && article.authorId !== actor.id) {
      throw new EditorialAuthorizationError('Unauthorized to preview this article draft');
    }

    const author = await User.findById(article.authorId).select('name image role bio').lean();

    return {
      id: article._id.toString(),
      title: article.title,
      subtitle: article.subtitle,
      slug: article.slug,
      summary: article.summary,
      excerpt: article.excerpt,
      bodyHtml: article.bodyHtml || '',
      bodyText: article.bodyText || '',
      readTimeMinutes: article.readTimeMinutes || 1,
      category: article.categoryId,
      celebrities: article.celebrityIds,
      tags: article.tags || [],
      isPremium: article.isPremium,
      status: article.status,
      version: article.version,
      author: author || { name: 'Staff Writer' },
      sources: (article.sources || []).map(s => ({
        title: s.title,
        url: s.url,
        publisher: s.publisher,
        publishedAt: s.publishedAt,
      })),
      updatedAt: article.updatedAt,
    };
  }
}

export const articleService = new ArticleService();
