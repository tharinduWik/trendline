import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { ERROR_CODES, type ApiErrorResponse, type ErrorCode } from '@trendline/shared';
import {
  ConcurrencyConflictError,
  WorkflowTransitionError,
  EditorialAuthorizationError,
} from '@trendline/domain';
import { logger } from '../logger.js';
import { getServerEnv } from '@trendline/config/server';

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode: number = 400,
    public details?: Array<{ path?: string; message: string }>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(
    message: string,
    details?: Array<{ path?: (string | number)[] | string; message: string }>,
  ) {
    const formatted = details?.map(d => ({
      path: Array.isArray(d.path) ? d.path.join('.') : d.path,
      message: d.message,
    }));
    return new AppError(ERROR_CODES.VALIDATION_ERROR, message, 400, formatted);
  }

  static unauthorized(message: string = 'Authentication required') {
    return new AppError(ERROR_CODES.UNAUTHORIZED, message, 401);
  }

  static forbidden(message: string = 'Access denied') {
    return new AppError(ERROR_CODES.FORBIDDEN, message, 403);
  }

  static notFound(message: string = 'Resource not found') {
    return new AppError(ERROR_CODES.NOT_FOUND, message, 404);
  }

  static conflict(message: string) {
    return new AppError(ERROR_CODES.CONFLICT, message, 409);
  }
}

export { AppError as ApiError };

// Centralized error handler
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const env = getServerEnv();
  const requestId = req.requestId || 'unknown_req';

  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    const details = err.errors.map(e => ({
      path: e.path.join('.'),
      message: e.message,
    }));

    const response: ApiErrorResponse = {
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed',
        details,
        requestId,
      },
    };

    logger.warn({ requestId, err: details }, 'Validation error');
    res.status(400).json(response);
    return;
  }

  // 2. Custom AppError
  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        requestId,
      },
    };

    logger.warn({ requestId, code: err.code, message: err.message }, 'Application error');
    res.status(err.statusCode).json(response);
    return;
  }

  // 2b. Domain Editorial Errors
  if (err instanceof ConcurrencyConflictError) {
    res.status(409).json({
      error: {
        code: ERROR_CODES.CONFLICT,
        message: err.message,
        details: [
          {
            path: 'version',
            message: `Current server version is ${err.currentVersion}, your client sent ${err.expectedVersion}`,
          },
        ],
        requestId,
      },
    });
    return;
  }

  if (err instanceof WorkflowTransitionError) {
    res.status(400).json({
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: err.message,
        requestId,
      },
    });
    return;
  }

  if (err instanceof EditorialAuthorizationError) {
    res.status(403).json({
      error: {
        code: ERROR_CODES.FORBIDDEN,
        message: err.message,
        requestId,
      },
    });
    return;
  }

  // 3. Fallback Internal Server Error
  const errorMessage =
    env.APP_ENV === 'production'
      ? 'An unexpected error occurred. Please contact support if the issue persists.'
      : err instanceof Error
        ? err.message
        : 'Unknown internal error';

  logger.error({ requestId, err }, 'Unhandled internal error');

  const response: ApiErrorResponse = {
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: errorMessage,
      requestId,
    },
  };

  res.status(500).json(response);
}
