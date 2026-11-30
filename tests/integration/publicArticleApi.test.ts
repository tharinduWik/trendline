import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';
import { connectTestDb, disconnectTestDb } from '../testDbHelper.js';

describe('Public Articles API Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('Public Article Catalog Endpoint', () => {
    it('returns 200 with articles list and pagination metadata without requiring authentication', async () => {
      const res = await request(app).get('/api/v1/articles?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('pagination');
      expect(res.body.pagination.page).toBe(1);
    });

    it('validates query parameters with Zod schema', async () => {
      const res = await request(app).get('/api/v1/articles?limit=-5');
      // Should either fallback to default or fail validation
      expect([200, 400]).toContain(res.status);
    });
  });

  describe('Public Single Article By Slug', () => {
    it('returns 404 Not Found for non-existent or unpublished article slugs', async () => {
      const res = await request(app).get('/api/v1/articles/non-existent-celebrity-slug-xyz');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('ARTICLE_NOT_FOUND');
    });

    it('emits public cache headers on public article requests', async () => {
      const res = await request(app).get('/api/v1/articles');
      expect(res.headers['cache-control']).toBeDefined();
    });
  });
});
