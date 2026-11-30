import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { USER_ROLE } from '@trendline/shared';
import {
  NewsDiscoveryService,
  ArticleGenerationService,
  AiBudgetService,
  GenerationTopicNotFoundError,
  getAiProvider,
  GenerationActor,
} from '@trendline/domain';
import { TrendingTopic } from '@trendline/database';
import { ApiError } from '../middleware/errors.js';

export const aiStudioRouter = Router();

// All AI Studio routes require authentication and editorial newsroom role
aiStudioRouter.use(requireAuth);
aiStudioRouter.use(
  requireRole(USER_ROLE.WRITER, USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
);

function getActor(req: any): GenerationActor {
  return {
    id: req.user.id,
    email: req.user.email,
    name: req.user.name,
    role: req.user.role,
  };
}

const discoveryService = new NewsDiscoveryService();
const generationService = new ArticleGenerationService();
const budgetService = new AiBudgetService();

// 1. Provider Health & Connectivity Check
aiStudioRouter.get('/health', async (req, res, next) => {
  try {
    const provider = getAiProvider();
    const health = await provider.getHealth();
    res.json({
      success: true,
      data: health,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 2. Budget & Quota Status
aiStudioRouter.get('/budget', async (req, res, next) => {
  try {
    const status = await budgetService.getBudgetStatus();
    res.json({
      success: true,
      data: status,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 3. Discover Current Entertainment Topics
const DiscoverSchema = z.object({
  forceMock: z.boolean().optional(),
});

aiStudioRouter.post('/topics/discover', async (req, res, next) => {
  try {
    const { forceMock } = DiscoverSchema.parse(req.body || {});
    const topics = await discoveryService.discoverTopics({ forceMock });
    res.json({
      success: true,
      data: topics,
      count: topics.length,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 4. List Discovered Topics
aiStudioRouter.get('/topics', async (req, res, next) => {
  try {
    const topics = await TrendingTopic.find()
      .sort({ editorialOpportunityScore: -1, discoveredAt: -1 })
      .limit(20)
      .lean();

    res.json({
      success: true,
      data: topics,
      count: topics.length,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 5. Add Manual Editorial Topic
const ManualTopicSchema = z.object({
  title: z.string().min(5, 'Topic title must be at least 5 characters').max(200),
  category: z.string().default('Celebrity News'),
  sourceName: z.string().optional(),
  sourceUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  snippet: z.string().optional(),
});

aiStudioRouter.post('/topics/manual', async (req, res, next) => {
  try {
    const input = ManualTopicSchema.parse(req.body);
    const topic = await discoveryService.addManualTopic(input);
    res.status(201).json({
      success: true,
      data: topic,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 6. Create Generation Batch
const CreateBatchSchema = z.object({
  topicIds: z
    .array(z.string().regex(/^[a-f\d]{24}$/i, 'Selected topic has an invalid identifier.'))
    .min(1, 'Select at least 1 topic')
    .max(10, 'Maximum 10 topics per batch'),
  provider: z.enum(['gemini', 'mock']).optional(),
});

aiStudioRouter.post('/batches', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const { topicIds, provider } = CreateBatchSchema.parse(req.body);
    const result = await generationService.createBatch(topicIds, actor, provider);

    res.status(201).json({
      success: true,
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    if (err instanceof GenerationTopicNotFoundError) {
      next(ApiError.notFound(err.message));
      return;
    }
    next(err);
  }
});

// 7. Get Batch Status & Jobs
aiStudioRouter.get('/batches/:id', async (req, res, next) => {
  try {
    const status = await generationService.getBatchStatus(req.params.id);
    res.json({
      success: true,
      data: status,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 8. Process Next Job in Batch (Bounded step execution for Vercel & serverless safety)
aiStudioRouter.post('/batches/:id/process-next', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const updatedStatus = await generationService.processNextBatchJob(req.params.id, actor);
    res.json({
      success: true,
      data: updatedStatus,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 9. Retry Failed Job
aiStudioRouter.post('/jobs/:id/retry', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const job = await generationService.retryJob(req.params.id, actor);
    res.json({
      success: true,
      data: job,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 10. Regenerate Individual Article Job
aiStudioRouter.post('/jobs/:id/regenerate', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const updatedBatch = await generationService.regenerateJob(req.params.id, actor);
    res.json({
      success: true,
      data: updatedBatch,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// 10. Cancel Remaining Jobs in Batch
aiStudioRouter.post('/batches/:id/cancel', async (req, res, next) => {
  try {
    const actor = getActor(req);
    const result = await generationService.cancelRemainingJobs(req.params.id, actor);
    res.json({
      success: true,
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});
