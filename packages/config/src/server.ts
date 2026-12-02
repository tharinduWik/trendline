import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';

// Helper to locate root .env if not already loaded
function loadEnv() {
  const possiblePaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../.env'),
    path.resolve(process.cwd(), '../.env'),
  ];
  for (const envPath of possiblePaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      break;
    }
  }
}

loadEnv();

const ServerEnvSchema = z.object({
  // Core
  APP_NAME: z.string().default('Trendline'),
  APP_ENV: z.enum(['development', 'demo', 'test', 'production']).default('development'),
  DEMO_MODE: z
    .string()
    .transform(val => val === 'true')
    .default('true'),
  APP_ORIGIN: z.string().default('http://localhost:3000'),
  WEB_PORT: z.coerce.number().default(3000),
  API_PORT: z.coerce.number().default(4000),
  API_INTERNAL_URL: z.string().default('http://localhost:4000'),

  // Database
  MONGODB_URI: z.string().optional().default(''),
  MONGODB_DATABASE: z.string().default('media_db'),

  // Cloudflare R2
  R2_ACCOUNT_ID: z.string().optional().default(''),
  R2_ENDPOINT: z.string().optional().default(''),
  R2_ACCESS_KEY_ID: z.string().optional().default(''),
  R2_SECRET_ACCESS_KEY: z.string().optional().default(''),
  R2_PUBLIC_BUCKET: z.string().default('media-assets'),
  R2_PRIVATE_BUCKET: z.string().default('media-drafts'),
  R2_PUBLIC_URL: z.string().optional().default(''),

  // Image Pipeline (Single Optimized Image Strategy)
  IMAGE_MAX_WIDTH: z.coerce.number().default(1200),
  IMAGE_MAX_HEIGHT: z.coerce.number().default(1200),
  IMAGE_QUALITY: z.coerce.number().default(75),
  IMAGE_MAX_UPLOAD_MB: z.coerce.number().default(10),
  IMAGE_MAX_PIXELS: z.coerce.number().default(25_000_000),
  IMAGE_CONCURRENCY: z.coerce.number().default(1),

  // AI & Automation
  AI_PROVIDER: z.enum(['mock', 'anthropic', 'gemini']).default('mock'),
  AI_PROVIDER_ENABLED: z
    .string()
    .transform(val => val === 'true')
    .default('false'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  AI_MAX_ARTICLES_PER_BATCH: z.coerce.number().default(10),
  AI_GENERATION_CONCURRENCY: z.coerce.number().default(1),
  AI_ALLOW_PAID_REQUESTS: z
    .string()
    .transform(val => val === 'true')
    .default('false'),
  AUTOMATION_ENABLED: z
    .string()
    .transform(val => val === 'true')
    .default('false'),
  NEWS_TIMEZONE: z.string().default('America/New_York'),
  NEWS_SCHEDULE: z.string().default('0 8 * * *'),
  NEWS_ARTICLES_PER_DAY: z.coerce.number().default(10),

  // Budgets & Monetization
  AI_DAILY_BUDGET_USD: z.coerce.number().default(0),
  AI_MONTHLY_BUDGET_USD: z.coerce.number().default(0),
  ADSENSE_ENABLED: z
    .string()
    .transform(val => val === 'true')
    .default('false'),
  PAYMENTS_MODE: z.enum(['mock', 'stripe']).default('mock'),

  // Auth
  BETTER_AUTH_SECRET: z
    .string()
    .default('development_secret_key_minimum_32_characters_for_trendline'),
  BETTER_AUTH_URL: z.string().default('http://localhost:3000'),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  EMAIL_PROVIDER_MODE: z.enum(['mock', 'smtp', 'resend']).default('mock'),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const result = ServerEnvSchema.safeParse(process.env);
  if (!result.success) {
    const errorDetails = result.error.errors
      .map(e => `${e.path.join('.')}: ${e.message}`)
      .join(', ');
    throw new Error(`[Config Error] Invalid server environment configuration: ${errorDetails}`);
  }

  // Validate production requirements:
  if (result.data.APP_ENV === 'production') {
    if (!result.data.MONGODB_URI) {
      throw new Error('[Config Error] MONGODB_URI is strictly required in production.');
    }
    if (!result.data.BETTER_AUTH_SECRET || result.data.BETTER_AUTH_SECRET.length < 32) {
      throw new Error(
        '[Config Error] BETTER_AUTH_SECRET must be at least 32 characters in production.',
      );
    }
  }

  cachedEnv = result.data;
  return cachedEnv;
}

export function resetServerEnvCache(): void {
  cachedEnv = null;
}
