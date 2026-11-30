import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../apps/api/src/app.js';

describe('API Error Handling & Middleware', () => {
  const app = createApp();

  it('should return standard 404 error envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).toContain('Route not found');
    expect(res.body.error.requestId).toBeDefined();
  });

  it('should accept and echo incoming X-Request-Id header', async () => {
    const customReqId = 'custom_req_12345';
    const res = await request(app).get('/api/v1/health').set('X-Request-Id', customReqId);

    expect(res.headers['x-request-id']).toBe(customReqId);
    expect(res.body.meta.requestId).toBe(customReqId);
  });

  it('should provide secure headers via helmet', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-dns-prefetch-control']).toBe('off');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });
});
