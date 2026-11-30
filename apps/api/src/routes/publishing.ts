import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import { PERMISSIONS, USER_ROLE } from '@trendline/shared';
import { Article, EditorialReview, AuditLog } from '@trendline/database';
import { PublishingService, type PublishingActor } from '@trendline/domain';

export const publishingRouter = Router();
const publishingService = new PublishingService();

// Require newsroom authentication
publishingRouter.use(requireAuth);
publishingRouter.use(
  requireRole(USER_ROLE.WRITER, USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
);

function getActor(req: any): PublishingActor {
  return {
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
  };
}

const ObjectIdSchema = z.string().refine(val => mongoose.Types.ObjectId.isValid(val), {
  message: 'Invalid ObjectId format',
});

/* =========================================================================
   1. PUBLICATION READINESS
   ========================================================================= */
publishingRouter.get('/articles/:id/readiness', async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const readiness = await publishingService.validatePublicationEligibility(id);
    res.json({ data: readiness });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   2. PUBLISH ARTICLE
   ========================================================================= */
publishingRouter.post(
  '/articles/:id/publish',
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const idempotencyKey = req.body.idempotencyKey ? String(req.body.idempotencyKey) : undefined;

      const result = await publishingService.publishArticle(id, actor, idempotencyKey);
      res.json({
        data: result.article,
        meta: {
          operationId: result.operation._id,
          stagedAssetsCount: result.operation.stagedAssets?.length || 0,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   2B. QUICK APPROVE & PUBLISH (Single-Click Newsroom Publish)
   ========================================================================= */
publishingRouter.post(
  '/articles/:id/quick-publish',
  requirePermission(PERMISSIONS.ARTICLE_APPROVE),
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const idempotencyKey = req.body?.idempotencyKey ? String(req.body.idempotencyKey) : undefined;

      const article = await Article.findById(id);
      if (!article) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Article not found.' } });
        return;
      }

      // Record explicit human approval by the logged-in editor/admin if not yet approved at current version
      if (article.status !== 'APPROVED' || article.approvedVersion !== article.version) {
        const now = new Date();
        article.status = 'APPROVED';
        article.approvedVersion = article.version;
        article.approvedBy = actor.id;
        article.approvedAt = now;
        await article.save();

        await EditorialReview.create({
          articleId: article._id,
          reviewedVersion: article.version,
          reviewerId: actor.id,
          decision: 'approved',
          notes: 'Approved and published directly from Newsroom Editor.',
          checklist: {
            factualAccuracy: true,
            sourceCredibility: true,
            headlineAccuracy: true,
            grammarReadability: true,
            originality: true,
            editorialTone: true,
            rightsClearedMedia: true,
          },
        });

        await AuditLog.create({
          actorId: actor.id,
          actorEmail: actor.email,
          action: 'editorial.article_approved',
          targetType: 'article',
          targetId: article._id.toString(),
          outcome: 'success',
          changes: {
            version: article.version,
            role: actor.role,
            method: 'quick_publish',
          },
        });
      }

      const result = await publishingService.publishArticle(id, actor, idempotencyKey);
      res.json({
        data: result.article,
        meta: {
          operationId: result.operation._id,
          stagedAssetsCount: result.operation.stagedAssets?.length || 0,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   3. UNPUBLISH ARTICLE
   ========================================================================= */
const UnpublishSchema = z.object({
  reason: z.string().min(3, 'A reason is required to unpublish an article.'),
});

publishingRouter.post(
  '/articles/:id/unpublish',
  requirePermission(PERMISSIONS.ARTICLE_UNPUBLISH),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const input = UnpublishSchema.parse(req.body);

      const article = await publishingService.unpublishArticle(id, input.reason, actor);
      res.json({ data: article });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   4. PUBLICATION HISTORY
   ========================================================================= */
publishingRouter.get('/articles/:id/history', async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const history = await publishingService.getPublicationHistory(id);
    res.json({ data: history });
  } catch (error) {
    next(error);
  }
});
