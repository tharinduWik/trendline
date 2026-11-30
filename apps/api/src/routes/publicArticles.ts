import { Router } from 'express';
import { PublicArticleService } from '@trendline/domain';

export const publicArticlesRouter = Router();
const publicArticleService = new PublicArticleService();

/* =========================================================================
   1. LIST PUBLISHED ARTICLES (Public)
   ========================================================================= */
publicArticlesRouter.get('/', async (req, res, next) => {
  try {
    const page = req.query.page ? parseInt(String(req.query.page), 10) : 1;
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 12;
    const categorySlug = req.query.category ? String(req.query.category) : undefined;
    const tag = req.query.tag ? String(req.query.tag) : undefined;
    const search = req.query.search ? String(req.query.search) : undefined;

    const result = await publicArticleService.listPublishedArticles({
      page,
      limit,
      categorySlug,
      tag,
      search,
    });

    // Public CDN cache-friendly headers
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.json({
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   2. GET PUBLISHED ARTICLE BY SLUG (Public with Premium Gate)
   ========================================================================= */
publicArticlesRouter.get('/:slug', async (req, res, next) => {
  try {
    const slug = req.params.slug;
    // The compatibility route is anonymous-only. Entitled reads use /api/v1/public/articles/:slug,
    // which performs session and subscription validation before returning a premium body.
    const article = await publicArticleService.getPublishedArticleBySlug(slug, false);
    if (!article) {
      res.status(404).json({
        error: {
          code: 'ARTICLE_NOT_FOUND',
          message:
            'The requested published article was not found or is no longer publicly available.',
        },
      });
      return;
    }

    if (article.isPremium) {
      // Must not be shared in CDN caches
      res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
      res.setHeader('Vary', 'Cookie');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }

    res.json({ data: article });
  } catch (error) {
    next(error);
  }
});
