import { Router } from 'express';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import { PERMISSIONS, USER_ROLE, type UserRole } from '@trendline/shared';
import { userService } from '../services/userService.js';
import { AuditLog, User, Article, MediaAsset, SystemSettings } from '@trendline/database';
import { ApiError } from '../middleware/errors.js';
import { z } from 'zod';
import mongoose from 'mongoose';

export const adminRouter = Router();

// All administrative routes require authenticated session
adminRouter.use(requireAuth);

/**
 * GET /api/v1/admin/stats
 * Dashboard summary statistics for the protected admin portal
 */
adminRouter.get(
  '/stats',
  requireRole(USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN, USER_ROLE.EDITOR),
  async (req, res, next) => {
    try {
      const [totalUsers, totalArticles, pendingReviews, totalMedia] = await Promise.all([
        User.countDocuments(),
        Article.countDocuments(),
        Article.countDocuments({ status: 'PENDING_REVIEW' }),
        MediaAsset.countDocuments(),
      ]);

      res.json({
        data: {
          users: totalUsers,
          articles: totalArticles,
          pendingReviews,
          mediaAssets: totalMedia,
          systemStatus: 'healthy',
        },
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /api/v1/admin/users
 * List users with pagination and role filter (requires USER_READ)
 */
adminRouter.get('/users', requirePermission(PERMISSIONS.USER_READ), async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
    const role = req.query.role as string | undefined;

    const result = await userService.listUsers(page, limit, role);

    res.json({
      data: result.users,
      meta: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
        requestId: req.id,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const RoleUpdateSchema = z.object({
  role: z.enum(Object.values(USER_ROLE) as [UserRole, ...UserRole[]]),
});

/**
 * PATCH /api/v1/admin/users/:id/role
 * Assign user role (requires ROLE_ASSIGN - strictly super_admin)
 */
adminRouter.patch(
  '/users/:id/role',
  requirePermission(PERMISSIONS.ROLE_ASSIGN),
  async (req, res, next) => {
    try {
      const targetUserId = req.params.id;
      if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
        throw ApiError.badRequest('Invalid user identifier.');
      }
      const parseResult = RoleUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw ApiError.badRequest('Invalid role parameter', parseResult.error.issues);
      }

      await userService.updateUserRole({
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role || USER_ROLE.READER,
        targetUserId,
        newRole: parseResult.data.role,
        requestId: req.id as string,
      });

      res.json({
        data: { message: `Role successfully updated to ${parseResult.data.role}.` },
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const StatusUpdateSchema = z.object({
  status: z.enum(['active', 'suspended']),
  reason: z.string().max(300).optional(),
});

/**
 * PATCH /api/v1/admin/users/:id/status
 * Suspend or reactivate user account (requires USER_MANAGE)
 */
adminRouter.patch(
  '/users/:id/status',
  requirePermission(PERMISSIONS.USER_MANAGE),
  async (req, res, next) => {
    try {
      const targetUserId = req.params.id;
      if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
        throw ApiError.badRequest('Invalid user identifier.');
      }
      const parseResult = StatusUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw ApiError.badRequest('Invalid status parameter', parseResult.error.issues);
      }

      await userService.updateUserStatus({
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        targetUserId,
        status: parseResult.data.status,
        reason: parseResult.data.reason,
        requestId: req.id as string,
      });

      res.json({
        data: { message: `Account status updated to ${parseResult.data.status}.` },
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /api/v1/admin/audit-logs
 * List security audit records (requires AUDIT_READ)
 */
adminRouter.get(
  '/audit-logs',
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (req, res, next) => {
    try {
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
      const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();

      res.json({
        data: logs,
        meta: {
          total: logs.length,
          requestId: req.id,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const DEFAULT_AI_ARTICLE_PROMPT =
  'Write like a sharp, charismatic American entertainment journalist — human, vivid, and exciting to read, never robotic or stiff. Open with an electric hook that pulls the reader straight into the story, weave in rich context about why fans and the industry care, and keep the pacing snappy with short, punchy paragraphs and compelling subheadings. Use natural conversational energy while staying strictly factual and attributing all claims to verified trade sources.';

/**
 * GET /api/v1/admin/settings/ai-prompt
 * Fetch the custom AI article writing prompt
 */
adminRouter.get(
  '/settings/ai-prompt',
  requireRole(USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const settings = await SystemSettings.findOne({ key: 'default' }).lean();
      res.json({
        data: {
          prompt: settings?.aiArticlePrompt || DEFAULT_AI_ARTICLE_PROMPT,
          defaultPrompt: DEFAULT_AI_ARTICLE_PROMPT,
          isCustom: Boolean(settings?.aiArticlePrompt),
        },
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

const AiPromptUpdateSchema = z.object({
  prompt: z.string().min(20, 'Prompt must be at least 20 characters.').max(4000),
});

/**
 * PUT /api/v1/admin/settings/ai-prompt
 * Update the custom AI article writing prompt
 */
adminRouter.put(
  '/settings/ai-prompt',
  requireRole(USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const parseResult = AiPromptUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw ApiError.badRequest('Invalid AI prompt format', parseResult.error.issues);
      }

      const updated = await SystemSettings.findOneAndUpdate(
        { key: 'default' },
        {
          $set: {
            aiArticlePrompt: parseResult.data.prompt.trim(),
            updatedBy: req.user!.id,
          },
        },
        { upsert: true, new: true },
      );

      await AuditLog.create({
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        action: 'settings.ai_prompt_updated',
        targetType: 'system_settings',
        targetId: updated._id.toString(),
        outcome: 'success',
        requestId: req.id as string,
      });

      res.json({
        data: {
          prompt: updated.aiArticlePrompt,
          defaultPrompt: DEFAULT_AI_ARTICLE_PROMPT,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
