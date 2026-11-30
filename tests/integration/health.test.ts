import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('API Health & Readiness Endpoints', () => {
  const app = createApp();

  describe('GET /api/v1/health', () => {
    it('should return 200 OK with liveness details', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('meta');

      const data = res.body.data;
      expect(data.status).toBe('ok');
      expect(typeof data.uptimeSeconds).toBe('number');
      expect(data.version).toBe('0.1.0');
      expect(res.headers['x-request-id']).toBeDefined();
    });
  });

  describe('GET /api/v1/ready', () => {
    it('should return readiness check with services status', async () => {
      const res = await request(app).get('/api/v1/ready');

      // In development/test with no MONGODB_URI, it returns 200 with unconfigured status
      expect([200, 503]).toContain(res.status);
      expect(res.body).toHaveProperty('data');

      const data = res.body.data;
      expect(data.services).toBeDefined();
      expect(data.services.database).toBeDefined();
      expect(data.services.storage).toBeDefined();
    });
  });
});
