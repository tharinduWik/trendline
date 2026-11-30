import { Router } from 'express';
import { requireAuth, resolveSubscription } from '../middleware/auth.js';
import { Article, ArticleVersion, User, Bookmark } from '@trendline/database';
import { PublicArticleService } from '@trendline/domain';
import mongoose from 'mongoose';
import { auth } from '../auth.js';
import { auditService } from '../services/auditService.js';
import { z } from 'zod';
import { ApiError } from '../middleware/errors.js';
import { fromNodeHeaders } from 'better-auth/node';

export const accountRouter = Router();
const publicArticleService = new PublicArticleService();

// All account routes require valid authentication
accountRouter.use(requireAuth);
accountRouter.use(resolveSubscription);

/**
 * GET /api/v1/account/me
 * Returns the current authenticated user's profile, role, and subscription entitlements.
 */
accountRouter.get('/me', async (req, res, next) => {
  try {
    const user = req.user!;
    const dbUser = await User.findById(user.id)
      .select('name email role status bio image createdAt updatedAt')
      .lean();

    // Prevent caching of personalized account data
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Vary', 'Cookie');

    res.json({
      data: {
        id: user.id,
        name: dbUser?.name || user.name,
        email: dbUser?.email || user.email,
        role: dbUser?.role || user.role,
        status: dbUser?.status || user.status,
        bio: dbUser?.bio,
        image: dbUser?.image,
        emailVerified: user.emailVerified,
        subscription: req.subscription,
        createdAt: dbUser?.createdAt,
      },
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
});

/**
 * PATCH /api/v1/account/profile
 * Update profile details (name, bio)
 */
accountRouter.patch('/profile', async (req, res, next) => {
  try {
    const parseResult = UpdateProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw ApiError.badRequest('Invalid profile parameters', parseResult.error.issues);
    }

    const { name, bio } = parseResult.data;
    const user = await User.findById(req.user!.id);
    if (!user) throw ApiError.notFound('User not found.');

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    await user.save();

    await auditService.logSecurityEvent({
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.profile_update',
      targetType: 'user',
      targetId: user.id,
      outcome: 'success',
      requestId: req.id as string,
    });

    res.json({
      data: {
        id: user.id,
        name: user.name,
        bio: user.bio,
      },
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/account/sessions/revoke-all
 * Revoke all active sessions for the current user
 */
accountRouter.post('/sessions/revoke-all', async (req, res, next) => {
  try {
    await auth.api.revokeSessions({
      headers: fromNodeHeaders(req.headers),
    });

    await auditService.logSecurityEvent({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'session.revoke_all',
      targetType: 'user',
      targetId: req.user!.id,
      outcome: 'success',
      requestId: req.id as string,
    });

    res.json({
      data: { message: 'All sessions successfully revoked.' },
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/account/bookmarks
 * List user's saved article bookmarks
 */
accountRouter.get('/bookmarks', async (req, res, next) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const articleIds = bookmarks.map(bookmark => bookmark.articleId.toString());
    const articles = await publicArticleService.getPublishedArticleCardsByIds(articleIds);
    const articlesById = new Map(articles.map(article => [article.id, article]));

    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Vary', 'Cookie');
    res.json({
      data: bookmarks
        .map(bookmark => ({
          id: bookmark._id.toString(),
          createdAt: bookmark.createdAt,
          article: articlesById.get(bookmark.articleId.toString()),
        }))
        .filter(bookmark => Boolean(bookmark.article)),
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

accountRouter.post('/bookmarks/:articleId', async (req, res, next) => {
  try {
    const articleId = req.params.articleId;
    if (!mongoose.Types.ObjectId.isValid(articleId)) {
      throw ApiError.badRequest('Invalid article identifier.');
    }
    const article = await Article.findOne({ _id: articleId, status: 'PUBLISHED' })
      .select('publishedVersion')
      .lean();
    if (!article?.publishedVersion) throw ApiError.notFound('Published article not found.');
    const snapshotExists = await ArticleVersion.exists({
      articleId: article._id,
      versionNumber: article.publishedVersion,
    });
    if (!snapshotExists) throw ApiError.notFound('Published article snapshot not found.');

    const bookmark = await Bookmark.findOneAndUpdate(
      { userId: req.user!.id, articleId: article._id },
      { $setOnInsert: { userId: req.user!.id, articleId: article._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(201).json({
      data: { id: bookmark._id.toString(), articleId, bookmarked: true },
      meta: { requestId: req.id },
    });
  } catch (error) {
    next(error);
  }
});

accountRouter.delete('/bookmarks/:articleId', async (req, res, next) => {
  try {
    const articleId = req.params.articleId;
    if (!mongoose.Types.ObjectId.isValid(articleId)) {
      throw ApiError.badRequest('Invalid article identifier.');
    }
    await Bookmark.deleteOne({ userId: req.user!.id, articleId });
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ data: { articleId, bookmarked: false }, meta: { requestId: req.id } });
  } catch (error) {
    next(error);
  }
});
