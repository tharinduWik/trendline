'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { signIn } from '@/lib/auth-client';
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const registered = searchParams.get('registered');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn.email({
        email,
        password,
      });

      if (res.error) {
        setError(res.error.message || 'Invalid email or password.');
        setLoading(false);
        return;
      }

      // Safe redirect: avoid open redirects by only allowing relative paths
      const safeRedirect =
        callbackUrl.startsWith('/') && !callbackUrl.startsWith('//') ? callbackUrl : '/';

      router.push(safeRedirect);
      router.refresh();
    } catch (error: unknown) {
      setError(
        error instanceof Error ? error.message : 'An unexpected error occurred during sign in.',
      );
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-zinc-200 dark:border-zinc-800">
      {registered && (
        <div className="mb-6 p-4 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm text-emerald-800 dark:text-emerald-200">
            Account created successfully. Please sign in below.
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="text-sm text-red-800 dark:text-red-200">{error}</div>
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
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
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-rose-600 hover:text-rose-500 dark:text-rose-400"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />
        </div>

        <Button
          type="submit"
          variant="crimson"
          size="lg"
          className="w-full font-semibold"
          isLoading={loading}
          disabled={!hydrated}
        >
          Sign In
        </Button>
      </form>

      <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-6 text-center">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          By signing in, you agree to Trendline’s Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      suppressHydrationWarning
      className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950"
    >
      <header className="px-6 py-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-900 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Trendline
        </Link>
        <ThemeToggle />
      </header>

      <div className="flex-1 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo size="lg" />
        <h2 className="mt-6 text-2xl font-serif font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Sign in to Trendline
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Or{' '}
          <Link
            href="/register"
            className="font-medium text-rose-600 hover:text-rose-500 dark:text-rose-400 transition-colors"
          >
            create a free reader account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Suspense
          fallback={
            <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-zinc-200 dark:border-zinc-800 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600 mx-auto"></div>
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
      </div>
    </div>
  );
}
