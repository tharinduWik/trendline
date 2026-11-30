import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('Editorial Publishing Engine API Integration Tests', () => {
  const app = createApp();

  describe('Unauthenticated Access Guards', () => {
    it('returns 401 Unauthorized when validating publication readiness without session', async () => {
      const res = await request(app).get(
        '/api/v1/editorial/publishing/articles/65f000000000000000000001/readiness',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when executing article publication without session', async () => {
      const res = await request(app)
        .post('/api/v1/editorial/publishing/articles/65f000000000000000000001/publish')
        .send({ notes: 'Publishing to production' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when unpublishing article without session', async () => {
      const res = await request(app)
        .post('/api/v1/editorial/publishing/articles/65f000000000000000000001/unpublish')
        .send({ reason: 'Retracting for edits' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when reading publication operations stream without session', async () => {
      const res = await request(app).get(
        '/api/v1/editorial/publishing/articles/65f000000000000000000001/operations',
      );
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
