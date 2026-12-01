import { createAuthClient } from 'better-auth/react';

const ssrBaseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
  (process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : '');

export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : ssrBaseUrl,
});

export const { signIn, signOut, signUp, useSession, getSession, resetPassword, verifyEmail } =
  authClient;
