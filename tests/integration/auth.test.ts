import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';
import { emailService } from '../../apps/api/src/services/emailService.js';

describe('Authentication & API Security Integration Tests', () => {
  const app = createApp();

  beforeAll(() => {
    emailService.clearOutbox();
  });

  describe('Unauthenticated Account Endpoints', () => {
    it('returns 401 Unauthorized when accessing /api/v1/account/me without session', async () => {
      const res = await request(app).get('/api/v1/account/me');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when revoking sessions without auth', async () => {
      const res = await request(app).post('/api/v1/account/sessions/revoke-all');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when reading bookmarks without auth', async () => {
      const res = await request(app).get('/api/v1/account/bookmarks');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('Unauthenticated Admin Endpoints', () => {
    it('returns 401 Unauthorized when accessing /api/v1/admin/stats without session', async () => {
      const res = await request(app).get('/api/v1/admin/stats');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing /api/v1/admin/users without session', async () => {
      const res = await request(app).get('/api/v1/admin/users');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing /api/v1/admin/audit-logs without session', async () => {
      const res = await request(app).get('/api/v1/admin/audit-logs');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('Better Auth Handler Mounting', () => {
    it('mounts auth endpoint at /api/auth/get-session and handles query', async () => {
      const res = await request(app).get('/api/auth/get-session');
      expect([200, 401]).toContain(res.status);
    });
  });

  describe('Mock Email Service Test Queue', () => {
    it('captures dispatched verification emails in memory without external network calls', async () => {
      await emailService.sendVerificationEmail({
        to: 'reader@trendline.news',
        name: 'Reader Test',
        token: 'test-token-12345',
      });

      const emails = emailService.getSentEmails();
      expect(emails.length).toBeGreaterThan(0);
      const last = emailService.getLastSentEmail();
      expect(last?.to).toBe('reader@trendline.news');
      expect(last?.subject).toContain('Verify');
      expect(last?.token).toBe('test-token-12345');

      emailService.clearOutbox();
      expect(emailService.getSentEmails().length).toBe(0);
    });

    it('captures dispatched password reset emails in memory', async () => {
      await emailService.sendPasswordResetEmail({
        to: 'reader@trendline.news',
        name: 'Reader Test',
        token: 'reset-token-67890',
      });

      const last = emailService.getLastSentEmail();
      expect(last?.to).toBe('reader@trendline.news');
      expect(last?.subject).toContain('Reset');
      expect(last?.token).toBe('reset-token-67890');

      emailService.clearOutbox();
    });
  });
});
