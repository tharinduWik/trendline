import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('AI Studio API Integration Tests', () => {
  const app = createApp();

  describe('Unauthenticated Access Guards', () => {
    it('returns 401 Unauthorized when accessing health without session', async () => {
      const res = await request(app).get('/api/v1/editorial/ai-studio/health');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing budget status without session', async () => {
      const res = await request(app).get('/api/v1/editorial/ai-studio/budget');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when discovering topics without session', async () => {
      const res = await request(app).post('/api/v1/editorial/ai-studio/topics/discover');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when querying topics without session', async () => {
      const res = await request(app).get('/api/v1/editorial/ai-studio/topics');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when adding manual topic without session', async () => {
      const res = await request(app)
        .post('/api/v1/editorial/ai-studio/topics/manual')
        .send({
          title: 'Sydney Sweeney Upcoming Thriller',
          category: 'Movies',
        });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when creating generation batch without session', async () => {
      const res = await request(app)
        .post('/api/v1/editorial/ai-studio/batches')
        .send({
          topics: [
            {
              title: 'Sydney Sweeney Upcoming Thriller',
              category: 'Movies',
            },
          ],
        });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when reading batch details without session', async () => {
      const res = await request(app).get('/api/v1/editorial/ai-studio/batches/batch_test_123');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when processing next job without session', async () => {
      const res = await request(app).post(
        '/api/v1/editorial/ai-studio/batches/batch_test_123/process-next',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when retrying job without session', async () => {
      const res = await request(app).post(
        '/api/v1/editorial/ai-studio/jobs/job_test_123/retry',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when regenerating job without session', async () => {
      const res = await request(app).post(
        '/api/v1/editorial/ai-studio/jobs/job_test_123/regenerate',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when cancelling batch without session', async () => {
      const res = await request(app).post(
        '/api/v1/editorial/ai-studio/batches/batch_test_123/cancel',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
