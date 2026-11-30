import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import { ApiError } from '../middleware/errors.js';
import { PERMISSIONS, USER_ROLE, ARTICLE_STATUS, CREATION_METHOD } from '@trendline/shared';
import {
  articlePresentationService,
  articleService,
  taxonomyService,
  type EditorialActor,
} from '@trendline/domain';
import { auditService } from '../services/auditService.js';

export const editorialRouter = Router();

// All editorial routes require authentication and newsroom role
editorialRouter.use(requireAuth);
editorialRouter.use(
  requireRole(USER_ROLE.WRITER, USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
);

function getActor(req: any): EditorialActor {
  return {
    id: req.user.id,
    email: req.user.email,
    name: req.user.name,
    role: req.user.role,
  };
}

const ObjectIdSchema = z.string().refine(val => mongoose.Types.ObjectId.isValid(val), {
  message: 'Invalid ObjectId format',
});

const PresentationRankSchema = z
  .number()
  .int()
  .min(1)
  .max(100)
  .nullable()
  .optional()
  .transform(value => value ?? undefined);

const ArticlePresentationSchema = z.object({
  homepageVisible: z.boolean().default(true),
  featureRank: PresentationRankSchema,
  breakingRank: PresentationRankSchema,
  trendingRank: PresentationRankSchema,
  relatedArticleIds: z.array(ObjectIdSchema).max(8).default([]),
});

editorialRouter.get(
  '/article-presentations',
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  async (_req, res, next) => {
    try {
      res.json({ data: await articlePresentationService.list() });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.put(
  '/articles/:id/presentation',
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  async (req, res, next) => {
    try {
      const input = ArticlePresentationSchema.parse(req.body);
      const actor = getActor(req);
      const presentation = await articlePresentationService.update(
        req.params.id as string,
        input,
        actor.id,
      );
      await auditService.logSecurityEvent({
        actorId: actor.id,
        actorEmail: actor.email,
        action: 'article.presentation_update',
        targetType: 'article',
        targetId: req.params.id as string,
        outcome: 'success',
        requestId: req.requestId,
        changes: input,
      });
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ data: presentation });
    } catch (error) {
      if (
        error instanceof Error &&
        [
          'Invalid article identifier.',
          'Only published articles can be presented.',
          'Published article snapshot not found.',
        ].includes(error.message)
      ) {
        next(ApiError.badRequest(error.message));
        return;
      }
      next(error);
    }
  },
);

/* =========================================================================
   1. EDITORIAL DASHBOARD
   ========================================================================= */

editorialRouter.get('/dashboard', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const data = await articleService.getEditorialDashboardStats(actor);

    res.json({
      data,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   2. ARTICLES MANAGEMENT & LISTING
   ========================================================================= */

const ArticleListQuerySchema = z.object({
  status: z.nativeEnum(ARTICLE_STATUS).optional(),
  categoryId: ObjectIdSchema.optional(),
  authorId: z.string().optional(),
  isPremium: z
    .enum(['true', 'false'])
    .transform(v => v === 'true')
    .optional(),
  creationMethod: z.nativeEnum(CREATION_METHOD).optional(),
  startDate: z
    .string()
    .datetime()
    .optional()
    .transform(v => (v ? new Date(v) : undefined)),
  endDate: z
    .string()
    .datetime()
    .optional()
    .transform(v => (v ? new Date(v) : undefined)),
  search: z.string().optional(),
  mine: z
    .enum(['true', 'false'])
    .transform(v => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.string().optional().default('-updatedAt'),
});

editorialRouter.get('/articles', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const filters = ArticleListQuerySchema.parse(req.query);
    const result = await articleService.listArticles(filters, actor);

    res.json({
      data: result.articles,
      meta: {
        ...result.pagination,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const CreateArticleSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  subtitle: z.string().max(300).optional(),
  slug: z.string().max(200).optional(),
  summary: z.string().min(10, 'Summary must be at least 10 characters').max(500),
  excerpt: z.string().max(500).optional(),
  categoryId: ObjectIdSchema,
  celebrityIds: z.array(ObjectIdSchema).optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
  isPremium: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  heroImageId: ObjectIdSchema.optional().nullable(),
  bodyJson: z.record(z.any()).optional(),
  sources: z
    .array(
      z.object({
        title: z.string().min(1),
        url: z.string().url('Source URL must be valid HTTP/HTTPS URL'),
        publisher: z.string().min(1),
        publishedAt: z
          .string()
          .datetime()
          .optional()
          .transform(v => (v ? new Date(v) : undefined)),
        notes: z.string().optional(),
      }),
    )
    .optional(),
  seo: z
    .object({
      metaTitle: z.string().max(100).optional(),
      metaDescription: z.string().max(200).optional(),
      canonicalUrl: z.string().url().optional(),
    })
    .optional(),
});

editorialRouter.post(
  '/articles',
  requirePermission(PERMISSIONS.ARTICLE_CREATE),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const input = CreateArticleSchema.parse(req.body);
      const article = await articleService.createArticle(input, actor);

      res.status(201).json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.get('/articles/:id', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const article = await articleService.getArticleById(req.params.id as string, actor);

    res.json({
      data: article,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const UpdateDraftSchema = z.object({
  expectedVersion: z.number().int().min(1, 'expectedVersion is required for concurrency control'),
  title: z.string().min(3).max(200).optional(),
  subtitle: z.string().max(300).optional(),
  slug: z.string().max(200).optional(),
  summary: z.string().min(10).max(500).optional(),
  excerpt: z.string().max(500).optional(),
  categoryId: ObjectIdSchema.optional(),
  celebrityIds: z.array(ObjectIdSchema).optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
  isPremium: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  heroImageId: ObjectIdSchema.optional().nullable(),
  inlineMediaIds: z.array(ObjectIdSchema).optional(),
  bodyJson: z.record(z.any()).optional(),
  sources: z
    .array(
      z.object({
        title: z.string().min(1),
        url: z.string().url('Source URL must be valid HTTP/HTTPS URL'),
        publisher: z.string().min(1),
        publishedAt: z
          .string()
          .datetime()
          .optional()
          .transform(v => (v ? new Date(v) : undefined)),
        notes: z.string().optional(),
      }),
    )
    .optional(),
  seo: z
    .object({
      metaTitle: z.string().max(100).optional(),
      metaDescription: z.string().max(200).optional(),
      canonicalUrl: z.string().url().optional(),
    })
    .optional(),
  changeNote: z.string().max(200).optional(),
});

editorialRouter.put(
  '/articles/:id/draft',
  requirePermission(PERMISSIONS.ARTICLE_EDIT_OWN),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const input = UpdateDraftSchema.parse(req.body);
      const article = await articleService.updateDraft(
        req.params.id as string,
        input,
        input.expectedVersion,
        actor,
      );

      res.json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   3. EDITORIAL WORKFLOW & REVIEW ACTIONS
   ========================================================================= */

editorialRouter.post(
  '/articles/:id/submit',
  requirePermission(PERMISSIONS.ARTICLE_SUBMIT),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const article = await articleService.submitForReview(req.params.id as string, actor);

      res.json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const RequestChangesSchema = z.object({
  notes: z.string().min(3, 'Reviewer notes are required when requesting changes'),
  checklist: z
    .object({
      factualAccuracy: z.boolean().optional(),
      sourceCredibility: z.boolean().optional(),
      headlineAccuracy: z.boolean().optional(),
      grammarReadability: z.boolean().optional(),
      originality: z.boolean().optional(),
      editorialTone: z.boolean().optional(),
      sensitiveClaimsConfirmed: z.boolean().optional(),
      copyrightClearance: z.boolean().optional(),
      defamationPrivacyChecked: z.boolean().optional(),
      seoReadiness: z.boolean().optional(),
      sourcesVerified: z.boolean().optional(),
      rightsClearedMedia: z.boolean().optional(),
    })
    .default({}),
});

editorialRouter.post(
  '/articles/:id/review/request-changes',
  requirePermission(PERMISSIONS.ARTICLE_REVIEW),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const input = RequestChangesSchema.parse(req.body);
      const article = await articleService.requestChanges(
        req.params.id as string,
        input.notes,
        input.checklist,
        actor,
      );

      res.json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const ApproveArticleSchema = z.object({
  notes: z.string().optional().default('Approved for editorial publication readiness'),
  checklist: z
    .object({
      factualAccuracy: z.boolean().optional(),
      sourceCredibility: z.boolean().optional(),
      headlineAccuracy: z.boolean().optional(),
      grammarReadability: z.boolean().optional(),
      originality: z.boolean().optional(),
      editorialTone: z.boolean().optional(),
      sensitiveClaimsConfirmed: z.boolean().optional(),
      copyrightClearance: z.boolean().optional(),
      defamationPrivacyChecked: z.boolean().optional(),
      seoReadiness: z.boolean().optional(),
      sourcesVerified: z.boolean().optional(),
      rightsClearedMedia: z.boolean().optional(),
    })
    .default({}),
});

editorialRouter.post(
  '/articles/:id/review/approve',
  requirePermission(PERMISSIONS.ARTICLE_APPROVE),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const input = ApproveArticleSchema.parse(req.body);
      const article = await articleService.approveArticle(
        req.params.id as string,
        input.notes,
        input.checklist,
        actor,
      );

      res.json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   4. REVISIONS, REVIEWS & TIMELINE
   ========================================================================= */

editorialRouter.get('/articles/:id/revisions', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const revisions = await articleService.listRevisions(req.params.id as string, actor);

    res.json({
      data: revisions,
      meta: {
        total: revisions.length,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

editorialRouter.get('/articles/:id/revisions/:versionNumber', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const versionNumber = parseInt(req.params.versionNumber as string, 10);
    if (isNaN(versionNumber)) throw ApiError.badRequest('Invalid version number');

    const revision = await articleService.getRevision(
      req.params.id as string,
      versionNumber,
      actor,
    );

    res.json({
      data: revision,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

editorialRouter.post(
  '/articles/:id/revisions/:versionNumber/restore',
  requirePermission(PERMISSIONS.ARTICLE_EDIT_OWN),
  async (req, res, next) => {
    try {
      const actor = getActor(req);
      const versionNumber = parseInt(req.params.versionNumber as string, 10);
      if (isNaN(versionNumber)) throw ApiError.badRequest('Invalid version number');

      const article = await articleService.restoreRevision(
        req.params.id as string,
        versionNumber,
        actor,
      );

      res.json({
        data: article,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.get('/articles/:id/reviews', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const reviews = await articleService.getReviews(req.params.id as string, actor);

    res.json({
      data: reviews,
      meta: {
        total: reviews.length,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

editorialRouter.get('/articles/:id/timeline', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const timeline = await articleService.getTimeline(req.params.id as string, actor);

    res.json({
      data: timeline,
      meta: {
        total: timeline.length,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   5. PRIVATE AUTHENTICATED PREVIEW
   ========================================================================= */

editorialRouter.get('/articles/:id/preview', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const previewData = await articleService.getArticlePreview(req.params.id as string, actor);

    // Private cache headers & non-indexable
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

    res.json({
      data: previewData,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   6. TAXONOMY: CATEGORIES
   ========================================================================= */

editorialRouter.get('/categories', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await taxonomyService.listCategories(includeInactive);

    res.json({
      data: categories,
      meta: {
        total: categories.length,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const CategoryCreateSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().max(100).optional(),
  description: z.string().max(300).optional(),
  displayOrder: z.number().int().optional(),
});

editorialRouter.post(
  '/categories',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const input = CategoryCreateSchema.parse(req.body);
      const category = await taxonomyService.createCategory(input);

      res.status(201).json({
        data: category,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const CategoryUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  slug: z.string().max(100).optional(),
  description: z.string().max(300).optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

editorialRouter.put(
  '/categories/:id',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const input = CategoryUpdateSchema.parse(req.body);
      const category = await taxonomyService.updateCategory(req.params.id as string, input);

      res.json({
        data: category,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.delete(
  '/categories/:id',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      await taxonomyService.deleteCategory(req.params.id as string);

      res.json({
        data: { success: true },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   7. TAXONOMY: TAGS
   ========================================================================= */

editorialRouter.get('/tags', async (req, res, next) => {
  try {
    const search = req.query.q as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));

    const result = await taxonomyService.listTags(search, page, limit);

    res.json({
      data: result.tags,
      meta: {
        ...result.pagination,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

editorialRouter.post(
  '/tags',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const name = z.string().min(1).max(50).parse(req.body.name);
      const tag = await taxonomyService.createTag(name);

      res.status(201).json({
        data: tag,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.put(
  '/tags/:id',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const name = z.string().min(1).max(50).parse(req.body.name);
      const tag = await taxonomyService.updateTag(req.params.id as string, name);

      res.json({
        data: tag,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.delete(
  '/tags/:id',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      await taxonomyService.deleteTag(req.params.id as string);

      res.json({
        data: { success: true },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   8. TAXONOMY: CELEBRITIES
   ========================================================================= */

editorialRouter.get('/celebrities', async (req, res, next) => {
  try {
    const search = req.query.q as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));

    const result = await taxonomyService.listCelebrities(search, page, limit);

    res.json({
      data: result.celebrities,
      meta: {
        ...result.pagination,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const CelebrityCreateSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().max(100).optional(),
  aliases: z.array(z.string().min(1)).optional(),
  bio: z.string().max(1000).optional(),
  primaryNiche: z.string().max(100).optional(),
});

editorialRouter.post(
  '/celebrities',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const input = CelebrityCreateSchema.parse(req.body);
      const celebrity = await taxonomyService.createCelebrity(input);

      res.status(201).json({
        data: celebrity,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const CelebrityUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  slug: z.string().max(100).optional(),
  aliases: z.array(z.string().min(1)).optional(),
  bio: z.string().max(1000).optional(),
  primaryNiche: z.string().max(100).optional(),
  isActive: z.boolean().optional(),
});

editorialRouter.put(
  '/celebrities/:id',
  requirePermission(PERMISSIONS.TAXONOMY_MANAGE),
  async (req, res, next) => {
    try {
      const input = CelebrityUpdateSchema.parse(req.body);
      const celebrity = await taxonomyService.updateCelebrity(req.params.id as string, input);

      res.json({
        data: celebrity,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

editorialRouter.get('/celebrities/:id', async (req, res, next) => {
  try {
    const celebrity = await taxonomyService.getCelebrityById(req.params.id as string);

    res.json({
      data: celebrity,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   9. AUTHORS METADATA
   ========================================================================= */

editorialRouter.get('/authors', async (req, res, next) => {
  try {
    const authors = await taxonomyService.listAuthors();

    res.json({
      data: authors,
      meta: {
        total: authors.length,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});
