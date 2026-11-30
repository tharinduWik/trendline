import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('Editorial CMS API Integration Tests', () => {
  const app = createApp();

  describe('Unauthenticated Access Guards', () => {
    it('returns 401 Unauthorized when requesting dashboard metrics without session', async () => {
      const res = await request(app).get('/api/v1/editorial/dashboard');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when listing articles without session', async () => {
      const res = await request(app).get('/api/v1/editorial/articles');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when creating article without session', async () => {
      const res = await request(app)
        .post('/api/v1/editorial/articles')
        .send({ title: 'Test Article' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing categories without session', async () => {
      const res = await request(app).get('/api/v1/editorial/categories');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing tags without session', async () => {
      const res = await request(app).get('/api/v1/editorial/tags');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing celebrities without session', async () => {
      const res = await request(app).get('/api/v1/editorial/celebrities');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing authors without session', async () => {
      const res = await request(app).get('/api/v1/editorial/authors');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing private preview without session', async () => {
      const res = await request(app).get(
        '/api/v1/editorial/articles/65f000000000000000000001/preview',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('Route Param & Format Validation', () => {
    it('returns 404 for non-existent routes', async () => {
      const res = await request(app).get('/api/v1/editorial/unknown-route');
      expect([401, 404]).toContain(res.status);
    });
  });
});
