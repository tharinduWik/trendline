import type { ErrorCode } from '../constants/index.js';

export interface ApiMeta {
  requestId: string;
  timestamp: string;
  nextCursor?: string | null;
  total?: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  path?: string;
  message: string;
}

export interface ApiErrorEnvelope {
  code: ErrorCode;
  message: string;
  details?: ApiErrorDetail[];
  requestId: string;
}

export interface ApiErrorResponse {
  error: ApiErrorEnvelope;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  uptimeSeconds: number;
  environment: string;
  version: string;
  timestamp: string;
}

export interface ReadinessCheckResponse {
  ready: boolean;
  services: {
    database: {
      status: 'connected' | 'disconnected' | 'unconfigured';
      required: boolean;
    };
    storage: {
      status: 'configured' | 'unconfigured';
      required: boolean;
    };
    worker?: {
      status: 'running' | 'idle' | 'disabled';
    };
  };
  timestamp: string;
}
