import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { brandingConfig } from '@trendline/config/public';
import { getServerEnv, resetServerEnvCache } from '@trendline/config/server';

describe('Config Package', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetServerEnvCache();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCache();
  });

  describe('Public Branding Config', () => {
    it('should export valid public branding without secrets', () => {
      expect(brandingConfig.brandName).toBe('Trendline');
      expect(brandingConfig.tagline).toBeDefined();
      expect(brandingConfig.siteDescription).toBeDefined();
      expect(brandingConfig.primaryColor).toBe('#0A0A0A');

      // Verify no secrets exist in public exports
      expect((brandingConfig as Record<string, unknown>).MONGODB_URI).toBeUndefined();
      expect((brandingConfig as Record<string, unknown>).R2_SECRET_ACCESS_KEY).toBeUndefined();
      expect((brandingConfig as Record<string, unknown>).BETTER_AUTH_SECRET).toBeUndefined();
    });
  });

  describe('Server Environment Config', () => {
    it('should load default development environment values', () => {
      process.env.APP_ENV = 'development';
      const env = getServerEnv();

      expect(env.APP_NAME).toBe('Trendline');
      expect(env.APP_ENV).toBe('development');
      expect(env.DEMO_MODE).toBe(true);
      expect(env.WEB_PORT).toBe(3000);
      expect(env.API_PORT).toBe(4000);
      expect(env.PAYMENTS_MODE).toBe('mock');
    });

    it('should throw an error in production if MONGODB_URI is missing', () => {
      process.env.APP_ENV = 'production';
      process.env.MONGODB_URI = '';

      expect(() => getServerEnv()).toThrowError(/MONGODB_URI is strictly required in production/);
    });
  });
});
