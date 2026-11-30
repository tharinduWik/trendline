import { Router } from 'express';
import type { Request, Response } from 'express';
import { checkDatabaseHealth } from '@trendline/database';
import { R2StorageService } from '@trendline/domain';
import { getServerEnv } from '@trendline/config/server';
import type {
  ApiSuccessResponse,
  HealthCheckResponse,
  ReadinessCheckResponse,
} from '@trendline/shared';

export const healthRouter = Router();

const processStartTime = Date.now();

/**
 * GET /api/v1/health
 * Liveness probe: returns 200 OK as long as process is alive and responsive.
 */
healthRouter.get('/health', (req: Request, res: Response) => {
  const env = getServerEnv();
  const uptimeSeconds = Math.floor((Date.now() - processStartTime) / 1000);

  const payload: HealthCheckResponse = {
    status: 'ok',
    uptimeSeconds,
    environment: env.APP_ENV,
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  };

  const response: ApiSuccessResponse<HealthCheckResponse> = {
    data: payload,
    meta: {
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    },
  };

  res.status(200).json(response);
});

/**
 * GET /api/v1/ready
 * Readiness probe: checks dependencies (MongoDB ping, R2 configuration).
 * Returns 200 if ready, or 503 if required dependencies are not available.
 */
healthRouter.get('/ready', async (req: Request, res: Response) => {
  const env = getServerEnv();
  const dbHealth = await checkDatabaseHealth();
  const storage = new R2StorageService();
  const storageConfigured = storage.isConfigured();

  // In production, database is strictly required
  const isReady = env.APP_ENV === 'production' ? dbHealth.status === 'connected' : true; // In dev/demo, allow partial readiness

  const readiness: ReadinessCheckResponse = {
    ready: isReady,
    services: {
      database: {
        status: dbHealth.status,
        required: env.APP_ENV === 'production',
      },
      storage: {
        status: storageConfigured ? 'configured' : 'unconfigured',
        required: false,
      },
      worker: {
        status: env.AUTOMATION_ENABLED ? 'running' : 'disabled',
      },
    },
    timestamp: new Date().toISOString(),
  };

  const response: ApiSuccessResponse<ReadinessCheckResponse> = {
    data: readiness,
    meta: {
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    },
  };

  const statusCode = isReady ? 200 : 503;
  res.status(statusCode).json(response);
});
