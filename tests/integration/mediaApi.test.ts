import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('Media Asset Management API Integration Tests', () => {
  const app = createApp();

  describe('Unauthenticated Access Guards', () => {
    it('returns 401 Unauthorized when listing media without session', async () => {
      const res = await request(app).get('/api/v1/media');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when uploading media without session', async () => {
      const res = await request(app)
        .post('/api/v1/media/upload')
        .field('altText', 'Test alt text')
        .field('attribution', 'Photographer')
        .field('licenseType', 'editorial');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when accessing media details without session', async () => {
      const res = await request(app).get('/api/v1/media/65f000000000000000000001');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when reviewing media rights without session', async () => {
      const res = await request(app)
        .post('/api/v1/media/65f000000000000000000001/review-rights')
        .send({ decision: 'verified', notes: 'Approved' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when updating focal point / crop without session', async () => {
      const res = await request(app)
        .patch('/api/v1/media/65f000000000000000000001/crop-focal-point')
        .send({ focalPoint: { x: 0.5, y: 0.5 } });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when deleting media without session', async () => {
      const res = await request(app).delete('/api/v1/media/65f000000000000000000001');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
