import { AuditLog } from '@trendline/database';
import { logger } from '../logger.js';

export interface AuditEventPayload {
  actorId?: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId?: string;
  outcome: 'success' | 'failure' | 'denied';
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  changes?: Record<string, unknown>;
  errorMessage?: string;
}

export const auditService = {
  /**
   * Log a security or authorization event.
   * Redacts any potential passwords, tokens, or credentials before persistence.
   */
  async logSecurityEvent(payload: AuditEventPayload): Promise<void> {
    try {
      const sanitizedChanges = payload.changes ? this.sanitizeData(payload.changes) : undefined;

      await AuditLog.create({
        actorId: payload.actorId,
        actorEmail: payload.actorEmail,
        action: payload.action,
        targetType: payload.targetType,
        targetId: payload.targetId,
        outcome: payload.outcome,
        requestId: payload.requestId,
        ipAddress: payload.ipAddress,
        userAgent: payload.userAgent,
        changes: sanitizedChanges,
        errorMessage: payload.errorMessage,
        createdAt: new Date(),
      });
    } catch (error) {
      // Never crash the primary application flow if audit logging encounters a write issue; log structured alert
      logger.error(
        { err: error, action: payload.action, requestId: payload.requestId },
        '[AuditService] Failed to record security audit log',
      );
    }
  },

  sanitizeData(data: Record<string, unknown>): Record<string, unknown> {
    const sensitiveKeys = [
      'password',
      'passwordHash',
      'token',
      'tokenHash',
      'secret',
      'authorization',
      'cookie',
      'apiKey',
    ];

    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (sensitiveKeys.some(s => key.toLowerCase().includes(s.toLowerCase()))) {
        sanitized[key] = '[REDACTED]';
      } else if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        sanitized[key] = this.sanitizeData(value as Record<string, unknown>);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  },
};
