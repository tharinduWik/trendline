'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { SiteHeader } from '@/components/editorial/SiteHeader';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { signIn, signUp } from '@/lib/auth-client';
import { AlertCircle } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await signUp.email({
        name,
        email,
        password,
      });

      if (res.error) {
        setError(res.error.message || 'Failed to create account.');
        setLoading(false);
        return;
      }

      if (newsletterConsent) {
        await fetch('/api/v1/public/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, consent: true, source: 'registration' }),
        }).catch(() => undefined);
      }

      router.push('/login?registered=true');
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred during registration.');
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const result = await signIn.social({ provider: 'google', callbackURL: '/' });
      if (result?.error) {
        setError(result.error.message || 'Google sign-up could not be started.');
        setGoogleLoading(false);
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Google sign-up could not be started.');
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <SiteHeader variant="minimal" backHref="/login" />
      <main className="flex min-h-[calc(100dvh-73px)] flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <BrandLogo size="lg" />
          <h2 className="mt-6 text-2xl font-serif font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
            Create your Trendline account
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-medium text-rose-600 hover:text-rose-500 dark:text-rose-400 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-zinc-200 dark:border-zinc-800">
            {error && (
              <div className="mb-6 p-4 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="text-sm text-red-800 dark:text-red-200">{error}</div>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <Input
                  label="Full name"
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>

              <label className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={event => setNewsletterConsent(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                />
                <span>Send me future Trendline editorial newsletters. This is optional.</span>
              </label>

              <div>
                <Input
                  label="Email address"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="reader@trendline.news"
                />
              </div>

              <div>
                <Input
                  label="Password (min 8 characters)"
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              <div>
                <Input
                  label="Confirm password"
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              <Button
                type="submit"
                variant="crimson"
                size="lg"
                className="w-full font-semibold"
                isLoading={loading}
              >
                Create Account
              </Button>
            </form>

            <>
              <div className="my-6 flex items-center gap-3" aria-hidden="true">
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                  or
                </span>
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={loading || googleLoading}
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 shadow-sm transition-colors hover:border-zinc-400 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
                  <path
                    fill="#4285F4"
                    d="M21.35 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.23a4.47 4.47 0 0 1-1.94 2.93v2.79h3.59c2.1-1.94 3.32-4.8 3.32-7.75Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 21.75c2.62 0 4.82-.87 6.43-2.36l-3.59-2.79c-1 .67-2.28 1.07-3.84 1.07-2.95 0-5.45-1.99-6.34-4.67H.95v2.88A9.71 9.71 0 0 0 12 21.75Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M4.66 13c-.22-.67-.35-1.38-.35-2.11s.13-1.44.35-2.11V5.9H.95a9.75 9.75 0 0 0 0 9.96L4.66 13Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.1c1.76 0 3.34.6 4.58 1.78l3.43-3.43C16.82.47 14.62-.75 12-.75A9.71 9.71 0 0 0 .95 5.9l3.71 2.88C5.55 6.1 8.05 4.1 12 4.1Z"
                  />
                </svg>
                {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
            </>

            <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-6 text-center">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                By registering, you agree to the{' '}
                <Link href="/terms" className="underline hover:text-rose-600">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="underline hover:text-rose-600">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
