import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import { pinoHttp } from 'pino-http';
import { connectDatabase } from '@trendline/database';
import { correlationMiddleware } from './middleware/correlation.js';
import { errorHandler } from './middleware/errors.js';
import { healthRouter } from './routes/health.js';
import { accountRouter } from './routes/account.js';
import { adminRouter } from './routes/admin.js';
import { editorialRouter } from './routes/editorial.js';
import { mediaRouter } from './routes/media.js';
import { publishingRouter } from './routes/publishing.js';
import { aiStudioRouter } from './routes/aiStudio.js';
import { publicArticlesRouter } from './routes/publicArticles.js';
import { publicRouter } from './routes/public.js';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth.js';
import { logger } from './logger.js';
import { getServerEnv } from '@trendline/config/server';
import { APP_DEFAULTS } from '@trendline/shared';

export function createApp() {
  const app = express();
  const env = getServerEnv();

  // Trust Vercel / reverse-proxy headers (X-Forwarded-Proto, X-Forwarded-For)
  app.set('trust proxy', 1);

  // Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: env.APP_ENV === 'production' ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Restricted CORS
  const corsOrigins = Array.from(
    new Set(
      [
        env.APP_ORIGIN,
        env.BETTER_AUTH_URL,
        ...(env.APP_ENV !== 'production' ? ['http://localhost:3000'] : []),
      ].filter(Boolean),
    ),
  );

  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    }),
  );

  // Correlation ID & Timing
  app.use(correlationMiddleware);

  // HTTP Request Logging
  app.use(
    pinoHttp({
      logger,
      genReqId: req => (req as express.Request).requestId,
      customLogLevel: (_req, res, err) => {
        if (res.statusCode >= 500 || err) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      autoLogging: {
        ignore: _req => false,
      },
    }),
  );

  // Body Parsing with size limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Ensure DB is connected before Better Auth routes so login returns a clear 503 instead of a blank 500
  app.use('/api/auth', async (req, res, next) => {
    if (mongoose.connection.readyState !== 1 && env.MONGODB_URI) {
      try {
        await connectDatabase({ role: 'api' });
      } catch {
        res.status(503).json({
          message:
            'Database unavailable: MongoDB Atlas rejected the connection. Add 0.0.0.0/0 (or your current IP) in MongoDB Atlas → Network Access.',
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message:
              'Database unavailable: MongoDB Atlas rejected the connection. Add 0.0.0.0/0 (or your current IP) in MongoDB Atlas → Network Access.',
            requestId: req.requestId,
          },
        });
        return;
      }
    }
    next();
  });

  // Routes
  app.all('/api/auth', toNodeHandler(auth));
  app.all('/api/auth/*', toNodeHandler(auth));
  app.use(APP_DEFAULTS.API_V1_PREFIX, healthRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/account`, accountRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/admin`, adminRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/editorial`, editorialRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/editorial/publishing`, publishingRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/editorial/ai-studio`, aiStudioRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/media`, mediaRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/articles`, publicArticlesRouter);
  app.use(`${APP_DEFAULTS.API_V1_PREFIX}/public`, publicRouter);

  // 404 Handler for unmatched routes
  app.use('*', (req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Route not found: ${req.method} ${req.originalUrl}`,
        requestId: req.requestId,
      },
    });
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
}
