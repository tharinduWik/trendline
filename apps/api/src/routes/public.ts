import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { z } from 'zod';
import { PublicArticleService } from '@trendline/domain';
import { NewsletterSubscriber, Subscription } from '@trendline/database';
import { SUBSCRIPTION_PLAN, USER_ROLE, type UserRole } from '@trendline/shared';
import { getServerEnv } from '@trendline/config/server';
import { auth } from '../auth.js';
import { ApiError } from '../middleware/errors.js';

export const publicRouter = Router();
const publicArticles = new PublicArticleService();
const env = getServerEnv();

const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const SearchSchema = PaginationSchema.extend({
  q: z.string().trim().min(2).max(80),
});

const SlugSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9-]+$/),
});

const NewsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform(value => value.toLowerCase()),
  consent: z.literal(true),
  source: z.enum(['homepage', 'article', 'footer']).default('homepage'),
});

const newsletterAttempts = new Map<string, { count: number; resetAt: number }>();
const searchAttempts = new Map<string, { count: number; resetAt: number }>();

function enforceWindowRateLimit(
  store: Map<string, { count: number; resetAt: number }>,
  req: Request,
  maximum: number,
  windowMs: number,
  message: string,
) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= maximum) throw new ApiError('RATE_LIMITED', message, 429);
  current.count += 1;
}

function enforceNewsletterRateLimit(req: Request) {
  enforceWindowRateLimit(
    newsletterAttempts,
    req,
    5,
    15 * 60 * 1000,
    'Too many newsletter requests. Please try again later.',
  );
}

async function resolvePublicAccess(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user) return { authenticated: false, entitled: false };
    const role =
      (session.user as typeof session.user & { role?: UserRole }).role || USER_ROLE.READER;
    const staffRoles: UserRole[] = [
      USER_ROLE.WRITER,
      USER_ROLE.EDITOR,
      USER_ROLE.ADMIN,
      USER_ROLE.SUPER_ADMIN,
    ];
    const staffEntitled = staffRoles.includes(role);
    if (staffEntitled) return { authenticated: true, entitled: true };

    const subscription = await Subscription.findOne({ userId: session.user.id }).lean();
    const active = Boolean(
      subscription &&
      subscription.status === 'active' &&
      subscription.plan !== SUBSCRIPTION_PLAN.FREE &&
      subscription.currentPeriodEnd > new Date(),
    );
    const simulatedAllowed = Boolean(
      subscription &&
      (!subscription.isSimulated || (env.APP_ENV !== 'production' && env.DEMO_MODE)),
    );
    return { authenticated: true, entitled: active && simulatedAllowed };
  } catch {
    return { authenticated: false, entitled: false };
  }
}

function setPublicCache(res: Response) {
  // Publishing and unpublishing must be visible immediately until a signed cache-purge bridge exists.
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
}

publicRouter.get('/home', async (_req, res, next) => {
  try {
    setPublicCache(res);
    res.json({ data: await publicArticles.getHomepageData() });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/articles', async (req, res, next) => {
  try {
    const query = PaginationSchema.extend({
      category: z.string().max(120).optional(),
      celebrity: z.string().max(120).optional(),
      tag: z.string().max(120).optional(),
      author: z.string().max(120).optional(),
    }).parse(req.query);
    const result = await publicArticles.listPublishedArticles({
      page: query.page,
      limit: query.limit,
      categorySlug: query.category,
      celebritySlug: query.celebrity,
      tag: query.tag,
      authorSlug: query.author,
    });
    setPublicCache(res);
    res.json({ data: result.items, pagination: result.pagination });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/search', async (req, res, next) => {
  try {
    enforceWindowRateLimit(
      searchAttempts,
      req,
      60,
      60 * 1000,
      'Too many search requests. Please try again shortly.',
    );
    const query = SearchSchema.parse(req.query);
    const result = await publicArticles.searchPublishedArticles(query.q, query.page, query.limit);
    setPublicCache(res);
    res.json({ data: result.items, pagination: result.pagination, meta: { query: query.q } });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/categories', async (_req, res, next) => {
  try {
    setPublicCache(res);
    res.json({ data: await publicArticles.getPublicCategories() });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/categories/:slug', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    const category = await publicArticles.getPublicCategory(slug);
    if (!category) throw ApiError.notFound('Category not found.');
    const query = PaginationSchema.parse(req.query);
    const articles = await publicArticles.listPublishedArticles({
      categorySlug: slug,
      page: query.page,
      limit: query.limit,
    });
    setPublicCache(res);
    res.json({ data: { category, articles: articles.items }, pagination: articles.pagination });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/celebrities/:slug', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    const celebrity = await publicArticles.getPublicCelebrity(slug);
    if (!celebrity) throw ApiError.notFound('Celebrity profile not found.');
    const query = PaginationSchema.parse(req.query);
    const articles = await publicArticles.listPublishedArticles({
      celebritySlug: slug,
      page: query.page,
      limit: query.limit,
    });
    setPublicCache(res);
    res.json({ data: { celebrity, articles: articles.items }, pagination: articles.pagination });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/tags/:slug', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    const query = PaginationSchema.parse(req.query);
    const articles = await publicArticles.listPublishedArticles({
      tag: slug,
      page: query.page,
      limit: query.limit,
    });
    if (articles.pagination.total === 0) throw ApiError.notFound('Tag page not found.');
    setPublicCache(res);
    res.json({
      data: { tag: { name: slug.replace(/-/g, ' '), slug }, articles: articles.items },
      pagination: articles.pagination,
    });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/authors/:slug', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    const author = await publicArticles.getPublicAuthorBySlug(slug);
    if (!author) throw ApiError.notFound('Author profile not found.');
    const query = PaginationSchema.parse(req.query);
    const articles = await publicArticles.listPublishedArticles({
      authorSlug: slug,
      page: query.page,
      limit: query.limit,
    });
    setPublicCache(res);
    res.json({ data: { author, articles: articles.items }, pagination: articles.pagination });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/articles/:slug/related', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    setPublicCache(res);
    res.json({ data: await publicArticles.getRelatedArticles(slug, 4) });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/articles/:slug', async (req, res, next) => {
  try {
    const { slug } = SlugSchema.parse(req.params);
    const access = await resolvePublicAccess(req);
    const article = await publicArticles.getPublishedArticleBySlug(slug, access.entitled);
    if (!article) throw ApiError.notFound('Published article not found.');

    if (access.authenticated || article.isPremium) {
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Vary', 'Cookie');
    } else {
      setPublicCache(res);
    }
    res.json({ data: article });
  } catch (error) {
    next(error);
  }
});

publicRouter.post('/newsletter', async (req, res, next) => {
  try {
    enforceNewsletterRateLimit(req);
    const input = NewsletterSchema.parse(req.body);
    const unsubscribeTokenHash = crypto
      .createHash('sha256')
      .update(crypto.randomBytes(32))
      .digest('hex');
    await NewsletterSubscriber.findOneAndUpdate(
      { email: input.email },
      {
        $set: {
          status: 'subscribed',
          subscribedAt: new Date(),
          unsubscribedAt: null,
          consentAt: new Date(),
          source: input.source,
          unsubscribeTokenHash,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(201).json({
      data: {
        subscribed: true,
        deliveryAvailable: false,
        message: 'Subscription saved. Newsletter delivery is not enabled in this demo environment.',
      },
    });
  } catch (error) {
    next(error);
  }
});
