'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { useSession } from '@/lib/auth-client';

type PlanId = 'free' | 'plus';

interface SelectableFeature {
  id: string;
  label: string;
  description: string;
  tier: 'both' | 'plus';
}

const SELECTABLE_FEATURES: SelectableFeature[] = [
  {
    id: 'morning-briefing',
    label: 'Morning Celebrity Briefing',
    description: 'Daily curated digest of the biggest entertainment stories.',
    tier: 'both',
  },
  {
    id: 'breaking-alerts',
    label: 'Breaking Story Alerts',
    description: 'Priority highlights when major entertainment news drops.',
    tier: 'both',
  },
  {
    id: 'cinema-reader',
    label: 'Cinema Reader Mode',
    description: 'High-contrast typography optimized for long-form reading.',
    tier: 'both',
  },
  {
    id: 'ad-free',
    label: 'Ad-Free Reading',
    description: 'Distraction-free articles without display placements.',
    tier: 'plus',
  },
  {
    id: 'plus-exclusives',
    label: 'Trendline Plus Exclusives',
    description: 'Full access to subscriber-only scoops and deep dives.',
    tier: 'plus',
  },
  {
    id: 'saved-sync',
    label: 'Saved Stories Sync',
    description: 'Keep your reading list and bookmarks synced to your account.',
    tier: 'plus',
  },
];

const FREE_PERKS = [
  'Full access to For You & Latest story feeds',
  'Category & celebrity topic browsing',
  'Up to 3 selectable reader features',
];

const PLUS_PERKS = [
  'Everything in Free',
  'All Trendline Plus exclusive stories',
  'Ad-free reading across all public pages',
  'All 6 selectable reader features included',
];

export function PlusPlans() {
  const { data: session } = useSession();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('plus');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    'morning-briefing',
    'ad-free',
    'plus-exclusives',
  ]);
  const [confirmed, setConfirmed] = useState(false);

  const toggleFeature = (feature: SelectableFeature) => {
    setConfirmed(false);
    if (feature.tier === 'plus' && selectedPlan === 'free') {
      setSelectedPlan('plus');
    }
    setSelectedFeatures(prev =>
      prev.includes(feature.id) ? prev.filter(id => id !== feature.id) : [...prev, feature.id],
    );
  };

  const handleSelectPlan = (plan: PlanId) => {
    setConfirmed(false);
    setSelectedPlan(plan);
    if (plan === 'free') {
      setSelectedFeatures(prev =>
        prev.filter(id => SELECTABLE_FEATURES.find(f => f.id === id)?.tier === 'both'),
      );
    }
  };

  return (
    <div className="space-y-12">
      {/* 2 Package Cards: Free ($0) and Plus ($1) */}
      <section aria-label="Membership packages" className="grid gap-6 md:grid-cols-2">
        {/* Free Package */}
        <div
          className={`relative rounded-2xl border p-6 sm:p-8 transition-all ${
            selectedPlan === 'free'
              ? 'border-zinc-900 dark:border-white bg-white dark:bg-zinc-900 shadow-lg ring-1 ring-zinc-900/10 dark:ring-white/10'
              : 'border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Starter
              </span>
              <h2 className="mt-1 font-headline text-2xl font-bold text-zinc-950 dark:text-white">
                Free
              </h2>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-zinc-950 dark:text-white">$0</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">forever</div>
            </div>
          </div>

          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            Essential celebrity &amp; entertainment coverage with the vertical story feed.
          </p>

          <ul className="mt-6 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
            {FREE_PERKS.map(perk => (
              <li key={perk} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => handleSelectPlan('free')}
            className={`mt-8 w-full rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
              selectedPlan === 'free'
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                : 'border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {selectedPlan === 'free' ? 'Selected: Free ($0)' : 'Choose Free ($0)'}
          </button>
        </div>

        {/* Trendline Plus Package ($1) */}
        <div
          className={`relative rounded-2xl border p-6 sm:p-8 transition-all ${
            selectedPlan === 'plus'
              ? 'border-rose-600 bg-white dark:bg-zinc-900 shadow-xl ring-2 ring-rose-600/20'
              : 'border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 hover:border-rose-500/60'
          }`}
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
            <Sparkles className="w-3 h-3" /> Most Popular
          </span>

          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">
                All-Access
              </span>
              <h2 className="mt-1 font-headline text-2xl font-bold text-zinc-950 dark:text-white">
                Trendline Plus
              </h2>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-zinc-950 dark:text-white">$1</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">per month</div>
            </div>
          </div>

          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            Unlock exclusive stories, ad-free reading, and every customizable member feature.
          </p>

          <ul className="mt-6 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
            {PLUS_PERKS.map(perk => (
              <li key={perk} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => handleSelectPlan('plus')}
            className={`mt-8 w-full rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
              selectedPlan === 'plus'
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'border border-rose-600 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
            }`}
          >
            {selectedPlan === 'plus' ? 'Selected: Plus ($1/mo)' : 'Choose Plus ($1/mo)'}
          </button>
        </div>
      </section>

      {/* Selectable Features */}
      <section aria-label="Select your features" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="font-headline text-xl font-bold text-zinc-950 dark:text-white">
              Customize your features
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Select the features you want enabled. Plus-only features automatically select the $1
              Plus package.
            </p>
          </div>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {selectedFeatures.length} of {SELECTABLE_FEATURES.length} selected
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SELECTABLE_FEATURES.map(feature => {
            const isSelected = selectedFeatures.includes(feature.id);
            const isPlusOnly = feature.tier === 'plus';

            return (
              <button
                key={feature.id}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => toggleFeature(feature)}
                className={`text-left rounded-xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  isSelected
                    ? 'border-rose-600 bg-rose-50/70 dark:bg-rose-950/30 dark:border-rose-500'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {feature.label}
                  </span>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isSelected
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-zinc-300 dark:border-zinc-700 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {feature.description}
                </p>

                <div className="mt-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isPlusOnly
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {isPlusOnly ? 'Plus ($1)' : 'Free & Plus'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Summary & Action Bar */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-950 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-rose-600" />
            <span>
              {selectedPlan === 'plus' ? 'Trendline Plus — $1 / month' : 'Free Plan — $0 / month'}
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {selectedFeatures.length > 0
              ? `Selected features: ${selectedFeatures
                  .map(id => SELECTABLE_FEATURES.find(f => f.id === id)?.label)
                  .filter(Boolean)
                  .join(', ')}`
              : 'No optional features selected.'}
          </p>
          {confirmed && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 pt-1">
              Selection saved for preview. Live card payments are disabled in this demo environment.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmed(true)}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {selectedPlan === 'plus' ? 'Continue with Plus ($1)' : 'Continue with Free'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <Link
            href={session?.user ? '/account' : '/login'}
            className="rounded-full border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {session?.user ? 'Account' : 'Sign in'}
          </Link>
        </div>
      </section>
    </div>
  );
}
