import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AdPlaceholder } from '@/components/editorial/AdPlaceholder';
import { ArticleCard } from '@/components/editorial/ArticleCard';
import { DashboardStatCard } from '@/components/admin/DashboardStatCard';
import { WorkflowStatusBadge } from '@/components/admin/WorkflowStatusBadge';
import { mockArticles } from '@/lib/mockData';

describe('Design System UI & Editorial Components', () => {
  describe('BrandLogo', () => {
    it('renders primary logo with SVG elements and wordmark parts', () => {
      const html = renderToStaticMarkup(<BrandLogo variant="primary" className="h-8" />);
      expect(html).toContain('<svg');
      expect(html).toContain('Trend');
      expect(html).toContain('line');
      expect(html).toContain('h-8');
    });

    it('renders monogram/symbol variant', () => {
      const html = renderToStaticMarkup(<BrandLogo variant="symbol" className="h-6" />);
      expect(html).toContain('<svg');
      expect(html).toContain('<path');
      expect(html).toContain('h-6');
    });
  });

  describe('Badge', () => {
    it('renders breaking news badge with crimson pulse styling', () => {
      const html = renderToStaticMarkup(<Badge variant="breaking">Breaking</Badge>);
      expect(html).toContain('Breaking');
      expect(html).toContain('bg-red-600');
      expect(html).toContain('text-white');
    });

    it('renders category and gold badges', () => {
      const catHtml = renderToStaticMarkup(<Badge variant="category">Movies</Badge>);
      expect(catHtml).toContain('Movies');
      expect(catHtml).toContain('bg-zinc-950');

      const goldHtml = renderToStaticMarkup(<Badge variant="gold">Trendline Plus</Badge>);
      expect(goldHtml).toContain('Trendline Plus');
      expect(goldHtml).toContain('bg-amber-100');
    });
  });

  describe('Button', () => {
    it('renders default button with children', () => {
      const html = renderToStaticMarkup(<Button>Click Me</Button>);
      expect(html).toContain('Click Me');
      expect(html).toContain('bg-zinc-900');
    });

    it('handles loading state with spinner', () => {
      const html = renderToStaticMarkup(<Button isLoading>Submit</Button>);
      expect(html).toContain('animate-spin');
      expect(html).toContain('disabled=""');
    });

    it('renders crimson and gold button variants', () => {
      const crimsonHtml = renderToStaticMarkup(<Button variant="crimson">Breaking Alert</Button>);
      expect(crimsonHtml).toContain('bg-rose-600');

      const goldHtml = renderToStaticMarkup(<Button variant="gold">Join Plus</Button>);
      expect(goldHtml).toContain('bg-amber-600');
    });
  });

  describe('AdPlaceholder', () => {
    it('renders leaderboard ad unit with reserved dimensions and advertisement label', () => {
      const html = renderToStaticMarkup(<AdPlaceholder format="leaderboard" />);
      expect(html).toContain('Advertisement');
      expect(html).toContain('728 × 90 Leaderboard');
      expect(html).toContain('min-h-[90px]');
    });

    it('renders rectangle ad unit', () => {
      const html = renderToStaticMarkup(<AdPlaceholder format="rectangle" />);
      expect(html).toContain('300 × 250 Medium Rectangle');
      expect(html).toContain('min-h-[250px]');
    });
  });

  describe('ArticleCard', () => {
    it('renders featured article headline, category and author', () => {
      const article = mockArticles[0];
      const html = renderToStaticMarkup(<ArticleCard article={article} variant="featured" />);
      expect(html).toContain(article.category?.name || '');
      expect(html).toContain(article.author.name);
      expect(html).toContain(`${article.readTimeMinutes} min`);
    });

    it('renders standard card layout with summary and attribution', () => {
      const standardArticle = mockArticles[1];
      const html = renderToStaticMarkup(
        <ArticleCard article={standardArticle} variant="standard" />,
      );
      expect(html).toContain(standardArticle.author.name);
      expect(html).toContain(`${standardArticle.readTimeMinutes} min`);
      expect(html).toContain(standardArticle.category?.name || '');
    });
  });

  describe('Admin Components', () => {
    it('renders DashboardStatCard with formatted metric and change indicator', () => {
      const html = renderToStaticMarkup(
        <DashboardStatCard label="Articles Published" value="1,429" delta="+12.4% vs last week" />,
      );
      expect(html).toContain('Articles Published');
      expect(html).toContain('1,429');
      expect(html).toContain('+12.4% vs last week');
    });

    it('renders WorkflowStatusBadge across editorial workflow stages', () => {
      const published = renderToStaticMarkup(<WorkflowStatusBadge status="PUBLISHED" />);
      expect(published).toContain('Published');

      const approved = renderToStaticMarkup(<WorkflowStatusBadge status="APPROVED" />);
      expect(approved).toContain('Approved');

      const draft = renderToStaticMarkup(<WorkflowStatusBadge status="DRAFT" />);
      expect(draft).toContain('Draft');
    });
  });
});
