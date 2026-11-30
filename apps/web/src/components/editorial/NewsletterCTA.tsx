'use client';

import { FormEvent, useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export function NewsletterCTA({
  source = 'homepage',
}: {
  source?: 'homepage' | 'article' | 'footer';
}) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('loading');
    const response = await fetch('/api/v1/public/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, consent, source }),
    });
    const payload = (await response.json()) as {
      data?: { message?: string };
      error?: { message?: string };
    };
    setStatus(response.ok ? 'success' : 'error');
    setMessage(
      payload.data?.message || payload.error?.message || 'Unable to save your subscription.',
    );
    if (response.ok) setEmail('');
  };

  return (
    <section className="w-full bg-zinc-950 text-white p-6 sm:p-8 rounded-lg border border-zinc-800 my-8 shadow-sm">
      <div className="max-w-2xl mx-auto text-center space-y-4">
        <span className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold tracking-widest text-rose-400">
          <Mail className="w-4 h-4" /> The Morning Trendline
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold font-headline">Join the newsletter list</h2>
        <p className="text-base text-zinc-300 leading-relaxed max-w-xl mx-auto">
          Save your interest in Trendline’s future editorial briefing. Email delivery is disabled
          during demo development, so no marketing email will be sent yet.
        </p>
        <form onSubmit={submit} className="space-y-3 max-w-lg mx-auto">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              className="bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-500"
            />
            <Button variant="crimson" isLoading={status === 'loading'} className="shrink-0">
              Save my interest
            </Button>
          </div>
          <label className="flex items-start gap-2 text-left text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={consent}
              onChange={event => setConsent(event.target.checked)}
              required
              className="mt-1"
            />
            <span>I consent to Trendline storing this email for future newsletter delivery.</span>
          </label>
        </form>
        {status !== 'idle' && status !== 'loading' && (
          <p
            role="status"
            className={status === 'success' ? 'text-sm text-emerald-400' : 'text-sm text-red-400'}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
