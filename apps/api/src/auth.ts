import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import mongoose from 'mongoose';
import type { Db } from 'mongodb';
import { getServerEnv } from '@trendline/config/server';
import { emailService } from './services/emailService.js';
import { auditService } from './services/auditService.js';
import { USER_ROLE, type UserRole } from '@trendline/shared';

const env = getServerEnv();

// Lazy DB proxy allowing Better Auth to use Mongoose's active DB instance once connected
const lazyDb = new Proxy({} as Db, {
  get(_target, prop) {
    const db = mongoose.connection.db;
    if (!db) {
      if (prop === 'collection') {
        return () => ({
          createIndex: async () => {},
          indexes: async () => [],
          findOne: async () => null,
        });
      }
      throw new Error('[Database Error] MongoDB connection is not established.');
    }
    const val = (db as any)[prop];
    return typeof val === 'function' ? val.bind(db) : val;
  },
});

const trustedOrigins = Array.from(
  new Set(
    [
      env.APP_ORIGIN,
      env.BETTER_AUTH_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
      ...(env.APP_ENV !== 'production'
        ? [
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost:4000',
            'http://127.0.0.1:4000',
          ]
        : []),
    ].filter(Boolean),
  ),
);

export const auth = betterAuth({
  database: mongodbAdapter(lazyDb),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    async sendResetPassword({ user, url, token }: { user: any; url: string; token: string }) {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: url,
        token,
      });
      await auditService.logSecurityEvent({
        actorId: user.id,
        actorEmail: user.email,
        action: 'auth.password_reset_request',
        targetType: 'user',
        targetId: user.id,
        outcome: 'success',
      });
    },
    async sendVerificationEmail({ user, url, token }: { user: any; url: string; token: string }) {
      await emailService.sendVerificationEmail({
        to: user.email,
        name: user.name,
        verificationUrl: url,
        token,
      });
      await auditService.logSecurityEvent({
        actorId: user.id,
        actorEmail: user.email,
        action: 'auth.verification_email_sent',
        targetType: 'user',
        targetId: user.id,
        outcome: 'success',
      });
    },
  },
  // OAuth credentials remain server-only. The button is only shown by the web app
  // when both values are configured, so local/demo email sign-in is unaffected.
  ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: USER_ROLE.READER,
        required: false,
      },
      status: {
        type: 'string',
        defaultValue: 'active',
        required: false,
      },
      bio: {
        type: 'string',
        required: false,
      },
    },
  },
  session: {
    expiresIn: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes cache
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = AuthSession['user'] & {
  role?: UserRole;
  status?: 'active' | 'suspended';
  bio?: string;
};
