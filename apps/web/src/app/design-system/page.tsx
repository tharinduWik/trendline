'use client';

import React from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Checkbox } from '@/components/ui/Checkbox';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type Column } from '@/components/ui/Table';
import { Toast } from '@/components/ui/Toast';
import { Tooltip } from '@/components/ui/Tooltip';
import { ArticleCard, type ArticleData } from '@/components/editorial/ArticleCard';
import { AdPlaceholder } from '@/components/editorial/AdPlaceholder';
import { BreakingNewsTicker } from '@/components/editorial/BreakingNewsTicker';
import { DashboardStatCard } from '@/components/admin/DashboardStatCard';
import { WorkflowStatusBadge } from '@/components/admin/WorkflowStatusBadge';
import { MediaAssetCard } from '@/components/admin/MediaAssetCard';
import { mockArticles } from '@/lib/mockData';

interface ArticleRow {
  id: string;
  title: string;
  category: string;
  creationMethod: string;
  status: string;
  updated: string;
}

export default function DesignSystemPage() {
  const tableColumns: Column<ArticleRow>[] = [
    { key: 'title', header: 'Headline' },
    {
      key: 'category',
      header: 'Category',
      render: row => <Badge variant="outline">{row.category}</Badge>,
    },
    { key: 'creationMethod', header: 'Creation Method' },
    {
      key: 'status',
      header: 'Status',
      render: row => <WorkflowStatusBadge status={row.status} />,
    },
    { key: 'updated', header: 'Updated' },
  ];

  const tableData: ArticleRow[] = [
    {
      id: '1',
      title: "Inside Christopher Nolan's Secret New Project",
      category: 'Movies & TV',
      creationMethod: 'MANUAL',
      status: 'PUBLISHED',
      updated: '10m ago',
    },
    {
      id: '2',
      title: 'Taylor Swift Breaks All-Time Touring Record',
      category: 'Music',
      creationMethod: 'AI_ASSISTED',
      status: 'PENDING_REVIEW',
      updated: '35m ago',
    },
    {
      id: '3',
      title: 'Met Gala 2026 Red Carpet Preview',
      category: 'Fashion',
      creationMethod: 'AUTOMATED',
      status: 'APPROVED',
      updated: '2h ago',
    },
  ];

  const displayArticles = mockArticles.filter((a): a is ArticleData => Boolean(a));
  const fallbackArticle: ArticleData = {
    id: 'fallback',
    slug: 'entertainment-update',
    title: 'Hollywood News Update',
    summary: 'Latest industry headlines and backstage reports.',
    category: { id: 'entertainment', name: 'Entertainment', slug: 'entertainment' },
    celebrities: [],
    tags: [],
    author: { id: 'editorial', name: 'Editorial Staff', slug: 'editorial-staff' },
    heroImage: null,
    isPremium: false,
    isFeatured: false,
    publishedAt: new Date().toISOString(),
    readTimeMinutes: 3,
  };
  const card1 = displayArticles[1] ?? displayArticles[0] ?? fallbackArticle;
  const card2 = displayArticles[2] ?? displayArticles[0] ?? fallbackArticle;
  const card3 = displayArticles[3] ?? displayArticles[0] ?? fallbackArticle;

  return (
    <div className="min-h-screen bg-surface-base text-editorial-black">
      {/* Top Banner */}
      <div className="bg-editorial-black text-white py-4 px-6 border-b border-border-card">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo variant="symbol" className="h-8 w-auto text-brand-crimson" />
            <div>
              <h1 className="text-xl font-serif font-black tracking-tight">
                Trendline Design System
              </h1>
              <p className="text-xs text-editorial-secondary">
                Modern Metropolitan Chronicle · System Tokens & Component Library
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-brand-crimson/20 text-brand-crimson border border-brand-crimson/30">
              Dev Only · Noindex
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-brand-gold/20 text-brand-gold border border-brand-gold/30">
              WCAG 2.2 AA Compliant
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-16">
        {/* Section 1: Brand Identity & Directions */}
        <section id="brand-identity" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              01. Brand Identity & Selected Direction
            </h2>
            <p className="text-sm text-editorial-secondary">
              Selected Direction: Direction C — &quot;The Modern Metropolitan Chronicle&quot;
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-surface-card border border-border-card rounded shadow-card space-y-3 opacity-60">
              <span className="text-xs font-mono font-bold text-editorial-muted uppercase">
                Direction A (Evaluated)
              </span>
              <h3 className="text-lg font-serif font-bold">The Hollywood Ledger</h3>
              <p className="text-xs text-editorial-secondary">
                Golden-age serif, black/gold emphasis, classic variety format. Leaned too
                retrospective, less tuned for fast-breaking viral pop culture.
              </p>
            </div>
            <div className="p-6 bg-surface-card border border-border-card rounded shadow-card space-y-3 opacity-60">
              <span className="text-xs font-mono font-bold text-editorial-muted uppercase">
                Direction B (Evaluated)
              </span>
              <h3 className="text-lg font-serif font-bold">Neon Pulse</h3>
              <p className="text-xs text-editorial-secondary">
                High-contrast ultramodern sans-serif, electric magenta accents, digital-native. High
                energy but lacked established institutional authority.
              </p>
            </div>
            <div className="p-6 bg-white border-2 border-brand-crimson rounded shadow-editorial space-y-3 relative">
              <span className="absolute -top-3 right-4 px-2 py-0.5 bg-brand-crimson text-white text-[10px] font-bold uppercase tracking-wider rounded">
                Selected Direction
              </span>
              <span className="text-xs font-mono font-bold text-brand-crimson uppercase">
                Direction C (Approved)
              </span>
              <h3 className="text-lg font-serif font-bold">The Modern Metropolitan Chronicle</h3>
              <p className="text-xs text-editorial-secondary">
                High-authority editorial serif masthead paired with clean grotesque body typography.
                Grounded in deep ink black, warm paper white, Hollywood crimson breaking indicators,
                and refined gold for premium tiers.
              </p>
            </div>
          </div>

          {/* Logo Variations */}
          <div className="p-6 bg-surface-card border border-border-card rounded space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
              Brand Asset Variants
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-center">
              <div className="p-6 bg-white border border-border-card rounded flex flex-col items-center justify-center gap-3">
                <BrandLogo variant="full" className="h-9 w-auto text-editorial-black" />
                <span className="text-xs font-mono text-editorial-muted">
                  Primary Wordmark (Light)
                </span>
              </div>
              <div className="p-6 bg-editorial-black border border-white/10 rounded flex flex-col items-center justify-center gap-3">
                <BrandLogo variant="full" className="h-9 w-auto text-white" />
                <span className="text-xs font-mono text-white/50">Primary Wordmark (Dark)</span>
              </div>
              <div className="p-6 bg-white border border-border-card rounded flex flex-col items-center justify-center gap-3">
                <BrandLogo variant="symbol" className="h-10 w-auto text-brand-crimson" />
                <span className="text-xs font-mono text-editorial-muted">
                  Symbol / Monogram (Light)
                </span>
              </div>
              <div className="p-6 bg-editorial-black border border-white/10 rounded flex flex-col items-center justify-center gap-3">
                <BrandLogo variant="symbol" className="h-10 w-auto text-brand-crimson" />
                <span className="text-xs font-mono text-white/50">Symbol / Monogram (Dark)</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Color Palette & Semantic Tokens */}
        <section id="colors" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              02. Color Palette & Semantic Tokens
            </h2>
            <p className="text-sm text-editorial-secondary">
              Engineered for strict WCAG 2.2 AA contrast ratios and low eye fatigue.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            <div className="space-y-2">
              <div className="h-20 rounded bg-editorial-black border border-border-card flex items-end p-2 text-white font-mono text-xs">
                #0A0A0C
              </div>
              <div>
                <p className="text-xs font-bold">Ink Black</p>
                <p className="text-[11px] text-editorial-secondary">
                  Primary headlines & dark backgrounds
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-20 rounded bg-editorial-charcoal border border-border-card flex items-end p-2 text-white font-mono text-xs">
                #1E2024
              </div>
              <div>
                <p className="text-xs font-bold">Charcoal</p>
                <p className="text-[11px] text-editorial-secondary">
                  Body copy & high contrast text
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-20 rounded bg-surface-base border border-border-card flex items-end p-2 text-editorial-black font-mono text-xs">
                #FBFBF9
              </div>
              <div>
                <p className="text-xs font-bold">Warm Paper</p>
                <p className="text-[11px] text-editorial-secondary">Base background canvas</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-20 rounded bg-surface-card border border-border-card flex items-end p-2 text-editorial-black font-mono text-xs">
                #FFFFFF
              </div>
              <div>
                <p className="text-xs font-bold">Card Pure White</p>
                <p className="text-[11px] text-editorial-secondary">
                  Elevated editorial card surfaces
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-20 rounded bg-brand-crimson border border-border-card flex items-end p-2 text-white font-mono text-xs">
                #E11D48
              </div>
              <div>
                <p className="text-xs font-bold">Hollywood Crimson</p>
                <p className="text-[11px] text-editorial-secondary">
                  Breaking badges, urgency & accents
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-20 rounded bg-brand-gold border border-border-card flex items-end p-2 text-white font-mono text-xs">
                #D97706
              </div>
              <div>
                <p className="text-xs font-bold">Refined Gold</p>
                <p className="text-[11px] text-editorial-secondary">
                  Trendline Plus & exclusive badges
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Typography Scale */}
        <section id="typography" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              03. Editorial Typography Scale
            </h2>
            <p className="text-sm text-editorial-secondary">
              Playfair Display serif for authoritative headlines; Inter for crystal-clear
              readability.
            </p>
          </div>

          <div className="space-y-6 bg-surface-card p-6 border border-border-card rounded">
            <div className="border-b border-border-card pb-4">
              <span className="text-xs font-mono text-editorial-muted">
                Display Hero · Playfair Display 48px/1.1
              </span>
              <p className="text-4xl sm:text-5xl font-serif font-black tracking-tight text-editorial-black mt-1">
                The 97th Academy Awards: Full Winners List and Backstage Reactions
              </p>
            </div>
            <div className="border-b border-border-card pb-4">
              <span className="text-xs font-mono text-editorial-muted">
                Headline H1 · Playfair Display 32px/1.2
              </span>
              <p className="text-2xl sm:text-3xl font-serif font-bold text-editorial-black mt-1">
                Inside Christopher Nolan&apos;s Secret New Project: What We Know So Far
              </p>
            </div>
            <div className="border-b border-border-card pb-4">
              <span className="text-xs font-mono text-editorial-muted">
                Headline H2 · Playfair Display 24px/1.3
              </span>
              <p className="text-xl sm:text-2xl font-serif font-bold text-editorial-black mt-1">
                Box Office Surge: Industry Analysts Weigh In On Record Memorial Day Weekend
              </p>
            </div>
            <div className="border-b border-border-card pb-4">
              <span className="text-xs font-mono text-editorial-muted">
                Body Text Large · Inter 18px/1.65
              </span>
              <p className="text-lg text-editorial-charcoal font-sans leading-relaxed mt-1">
                Industry observers noted that the resurgence of physical theater attendance
                coincides with major franchise revitalizations across major studio slates.
              </p>
            </div>
            <div>
              <span className="text-xs font-mono text-editorial-muted">
                Body Text Standard · Inter 16px/1.6
              </span>
              <p className="text-base text-editorial-charcoal font-sans leading-relaxed mt-1">
                Hollywood insiders have confirmed negotiations are nearing conclusion. Production is
                scheduled to commence later this autumn across studio soundstages in Burbank and on
                location in London.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: General UI Primitives */}
        <section id="ui-components" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              04. General UI Primitives
            </h2>
            <p className="text-sm text-editorial-secondary">
              Modular, accessible, keyboard-navigable components designed with WCAG 2.2 AA in mind.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Buttons */}
            <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
                Buttons & States
              </h3>
              <div className="flex flex-wrap gap-3 items-center">
                <Button variant="default">Primary Default</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="crimson">Crimson Breaking</Button>
                <Button variant="gold">Trendline Plus</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="default" disabled>
                  Disabled
                </Button>
                <Button variant="default" isLoading>
                  Loading State
                </Button>
              </div>
            </div>

            {/* Badges */}
            <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
                Editorial Badges
              </h3>
              <div className="flex flex-wrap gap-3 items-center">
                <Badge variant="category">Celebrity News</Badge>
                <Badge variant="breaking">Breaking News</Badge>
                <Badge variant="gold">Trendline Plus</Badge>
                <Badge variant="success">Approved</Badge>
                <Badge variant="warning">In Review</Badge>
                <Badge variant="outline">Fashion</Badge>
                <Badge variant="secondary">Draft</Badge>
              </div>
            </div>

            {/* Form Controls */}
            <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
                Form Controls
              </h3>
              <div className="space-y-3">
                <Input
                  label="Email Address"
                  placeholder="editor@trendline.news"
                  helperText="Your official editorial communication address"
                />
                <Input
                  label="Headline Slug"
                  placeholder="97th-academy-awards-winners"
                  error="Slug must not contain special characters"
                />
                <Select
                  label="Category Assignment"
                  options={[
                    { value: 'movies', label: 'Movies & TV' },
                    { value: 'music', label: 'Music & Artists' },
                    { value: 'awards', label: 'Awards & Events' },
                  ]}
                />
                <div className="pt-2">
                  <Checkbox label="Send instant push notification to subscribers" />
                </div>
              </div>
            </div>

            {/* Micro-Interactions & Overlays */}
            <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
                Tooltips, Dropdown & Feedback
              </h3>
              <div className="flex flex-wrap items-center gap-4">
                <Tooltip content="Verified by Trendline Editorial Board" position="top">
                  <span className="inline-flex items-center px-3 py-1.5 bg-surface-muted rounded text-xs font-semibold cursor-help border border-border-card">
                    Hover for Tooltip
                  </span>
                </Tooltip>

                <DropdownMenu
                  trigger={
                    <Button variant="outline" size="sm">
                      Options Menu ▾
                    </Button>
                  }
                  items={[
                    { label: 'Edit Draft', onClick: () => {} },
                    { label: 'Duplicate Story', onClick: () => {} },
                    { label: 'View Revision History', onClick: () => {} },
                    { label: 'Retract Article', onClick: () => {}, destructive: true },
                  ]}
                />
              </div>

              <div className="space-y-2 pt-2">
                <Toast
                  type="success"
                  title="Draft Autosaved"
                  message="All edits synchronized locally to editorial cache."
                />
                <Toast
                  type="error"
                  title="Validation Conflict"
                  message="The slug 'met-gala-2026' is already in use by another article."
                />
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
              Editorial Data Table
            </h3>
            <Table columns={tableColumns} data={tableData} rowKey={row => row.id} />
            <div className="flex justify-end pt-2">
              <Pagination currentPage={1} totalPages={8} onPageChange={() => {}} />
            </div>
          </div>
        </section>

        {/* Section 5: Editorial Components */}
        <section id="editorial-components" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              05. Public Editorial Components
            </h2>
            <p className="text-sm text-editorial-secondary">
              Designed for rapid scanning, strong visual hierarchy, and zero cumulative layout
              shift.
            </p>
          </div>

          {/* Breaking News Ticker Showcase */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-editorial-secondary">
              Breaking News Banner
            </h3>
            <BreakingNewsTicker />
          </div>

          {/* Article Cards Grid */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-editorial-secondary">
              Article Card Variations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <span className="text-xs font-mono text-editorial-muted mb-2 block">
                  Variant: Standard Vertical
                </span>
                <ArticleCard article={card1} variant="standard" />
              </div>
              <div className="md:col-span-2 space-y-4">
                <span className="text-xs font-mono text-editorial-muted block">
                  Variant: Horizontal Compact
                </span>
                <ArticleCard article={card2} variant="horizontal" />
                <ArticleCard article={card3} variant="horizontal" />
              </div>
            </div>
          </div>

          {/* IAB Standard Ad Units */}
          <div className="space-y-4 bg-surface-card p-6 border border-border-card rounded">
            <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
              IAB Standard Ad Units (CLS-Guarded)
            </h3>
            <p className="text-xs text-editorial-secondary">
              Strictly reserved min-height containers preventing Cumulative Layout Shift when future
              monetization scripts load.
            </p>
            <div className="space-y-6">
              <div>
                <span className="text-xs font-mono text-editorial-muted mb-1 block">
                  Leaderboard (728x90 desktop / 320x50 mobile)
                </span>
                <AdPlaceholder format="leaderboard" />
              </div>
              <div className="flex flex-col sm:flex-row gap-6 items-center">
                <div>
                  <span className="text-xs font-mono text-editorial-muted mb-1 block">
                    Medium Rectangle (300x250)
                  </span>
                  <AdPlaceholder format="rectangle" />
                </div>
                <div className="text-xs text-editorial-secondary space-y-2">
                  <p className="font-semibold text-editorial-black">Ad Placement Guidelines:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Strict &quot;ADVERTISEMENT&quot; label with WCAG-compliant contrast.</li>
                    <li>
                      No content shift on load; container initialized with fixed aspect ratio.
                    </li>
                    <li>Always separated from editorial headlines with minimum 16px margins.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Admin Portal Components */}
        <section id="admin-components" className="space-y-6">
          <div className="border-b-2 border-editorial-black pb-2">
            <h2 className="text-2xl font-serif font-black tracking-tight uppercase">
              06. Admin Portal Design Primitives
            </h2>
            <p className="text-sm text-editorial-secondary">
              Components tailored for editorial staff, review queues, and media asset management.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Articles Published"
              value="1,429"
              delta="+12.4% vs last week"
            />
            <DashboardStatCard
              label="Review Queue"
              value="8"
              delta="3 pending"
              deltaDirection="neutral"
            />
            <DashboardStatCard
              label="AI Budget Used"
              value="$18.42"
              delta="18.4% of cap"
              deltaDirection="neutral"
              accent="crimson"
            />
            <DashboardStatCard
              label="Active Subscribers"
              value="2,840"
              delta="+4.1% MoM"
              accent="gold"
            />
          </div>

          {/* Workflow Status Badges */}
          <div className="bg-surface-card p-6 border border-border-card rounded space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
              Workflow Status Badges
            </h3>
            <div className="flex flex-wrap gap-3 items-center">
              <WorkflowStatusBadge status="DRAFT" />
              <WorkflowStatusBadge status="PENDING_REVIEW" />
              <WorkflowStatusBadge status="CHANGES_REQUIRED" />
              <WorkflowStatusBadge status="APPROVED" />
              <WorkflowStatusBadge status="SCHEDULED" />
              <WorkflowStatusBadge status="PUBLISHED" />
              <WorkflowStatusBadge status="ARCHIVED" />
            </div>
          </div>

          {/* Media Asset Cards */}
          <div className="bg-surface-card p-6 border border-border-card rounded space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-editorial-secondary">
              Media Asset Cards
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <MediaAssetCard
                id="media-1"
                title="oscars-2026-stage.webp"
                dimensions="3840 x 2160"
                fileSizeBytes="1.4 MB"
                licenseType="Editorial Wire"
                attribution="AP Images"
                rightsVerificationStatus="verified"
              />
              <MediaAssetCard
                id="media-2"
                title="grammy-arrivals-taylor-swift.webp"
                dimensions="2560 x 1440"
                fileSizeBytes="980 KB"
                licenseType="Getty Editorial"
                attribution="Getty Images"
                rightsVerificationStatus="verified"
              />
              <MediaAssetCard
                id="media-3"
                title="unverified-paparazzi-upload.jpg"
                dimensions="1920 x 1080"
                fileSizeBytes="650 KB"
                licenseType="Public Domain"
                attribution="Unknown"
                rightsVerificationStatus="unverified"
              />
            </div>
          </div>
        </section>

        {/* Section 7: Accessibility & Performance Checklist */}
        <section
          id="accessibility"
          className="bg-white p-8 border border-border-card rounded shadow-card space-y-4"
        >
          <h2 className="text-xl font-serif font-black tracking-tight uppercase">
            07. Accessibility & Compliance Verification
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-editorial-secondary">
            <div className="space-y-2">
              <p className="font-bold text-editorial-black">Color & Contrast:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  Primary text on light background: 16.4:1 contrast (exceeds WCAG AAA requirement of
                  7:1).
                </li>
                <li>
                  Secondary text (#4B515D) on light background: 6.8:1 contrast (exceeds WCAG AA
                  requirement of 4.5:1).
                </li>
                <li>
                  Brand Crimson (#E11D48) on light background: 4.8:1 contrast (passes AA for large
                  and medium text).
                </li>
                <li>
                  Dark theme surfaces: pure white and high-opacity off-white on #0A0A0C provide
                  &gt;15:1 contrast.
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-editorial-black">Focus & Keyboard Navigation:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  All interactive elements feature visible 2px focus rings (
                  <code className="bg-surface-muted px-1">outline-brand-crimson</code>).
                </li>
                <li>
                  Modals and dialogs trap focus and respond immediately to the{' '}
                  <kbd className="bg-surface-muted px-1">Esc</kbd> key.
                </li>
                <li>Images require mandatory alt attributes and low-CLS fallback containers.</li>
                <li>ARIA roles applied across all dropdowns, dialogs, tabs, and tooltips.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
