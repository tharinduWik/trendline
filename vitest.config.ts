import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules', 'dist', '.next', 'docs'],
    },
  },
  resolve: {
    alias: {
      '@trendline/shared': path.resolve(__dirname, './packages/shared/src/index.ts'),
      '@trendline/config/public': path.resolve(__dirname, './packages/config/src/public.ts'),
      '@trendline/config/server': path.resolve(__dirname, './packages/config/src/server.ts'),
      '@trendline/config': path.resolve(__dirname, './packages/config/src/index.ts'),
      '@trendline/database': path.resolve(__dirname, './packages/database/src/index.ts'),
      '@trendline/domain': path.resolve(__dirname, './packages/domain/src/index.ts'),
      '@': path.resolve(__dirname, './apps/web/src'),
    },
  },
});
