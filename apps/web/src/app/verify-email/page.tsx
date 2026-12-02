'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { SiteHeader } from '@/components/editorial/SiteHeader';
import { Button } from '@/components/ui/Button';
import { verifyEmail } from '@/lib/auth-client';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('Missing email verification token.');
      return;
    }

    verifyEmail({
      query: { token },
    })
      .then(res => {
        if (res.error) {
          setStatus('error');
          setErrorMessage(res.error.message || 'Verification token invalid or expired.');
        } else {
          setStatus('success');
        }
      })
      .catch(err => {
        setStatus('error');
        setErrorMessage(err?.message || 'Error occurred during verification.');
      });
  }, [token]);

  return (
    <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-zinc-200 dark:border-zinc-800 text-center">
      {status === 'verifying' && (
        <div className="space-y-4">
          <Loader2 className="w-8 h-8 text-rose-600 animate-spin mx-auto" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Verifying your email address...
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-4">
          <div className="mx-auto w-12 h-12 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-serif font-bold text-zinc-900 dark:text-zinc-100">
            Email verified!
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Thank you for confirming your email address. Your account is now fully verified.
          </p>
          <div className="pt-2">
            <Link href="/login">
              <Button variant="crimson" className="w-full font-semibold">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4">
          <div className="mx-auto w-12 h-12 bg-red-100 dark:bg-red-950/60 rounded-full flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-serif font-bold text-zinc-900 dark:text-zinc-100">
            Verification failed
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{errorMessage}</p>
          <div className="pt-2">
            <Link href="/login">
              <Button variant="outline" className="w-full">
                Return to sign in
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <SiteHeader variant="minimal" backHref="/login" />
      <main className="flex min-h-[calc(100dvh-73px)] flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <BrandLogo size="lg" />
          <h2 className="mt-6 text-2xl font-serif font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
            Email Verification
          </h2>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Suspense
            fallback={
              <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-sm sm:rounded-lg sm:px-10 border border-zinc-200 dark:border-zinc-800 text-center">
                <Loader2 className="w-8 h-8 text-rose-600 animate-spin mx-auto" />
              </div>
            }
          >
            <VerifyEmailContent />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
