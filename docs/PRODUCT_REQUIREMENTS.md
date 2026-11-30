# Trendline — Product Requirements Document (PRD)

**Product Name:** Trendline  
**Tagline:** _Stay Ahead of What's Trending._  
**Primary Audience:** United States (American English)  
**Industry:** Celebrity News & Entertainment Media  
**Phase:** 00A — Product Requirements & System Architecture (MVP Specification)

---

## 1. Product Vision & Business Objectives

Trendline is an AI-assisted celebrity news and entertainment publishing platform built around **human-in-the-loop editorial approval**. It combines automated US trend discovery and AI-assisted drafting with a fast, modern, three-stage reading experience and a full-featured manual CMS.

### 1.1 Business Objectives

- **Advertising Revenue:** Support Google AdSense-ready placement zones without degrading reading UX or forcing artificial page reloads.
- **Subscription Revenue:** Demonstrate recurring premium membership tiers (exclusive deep-dives, ad-free reading, early access).
- **Organic US Search Traffic:** Deliver server-rendered, SEO-optimized permanent article URLs with structured metadata (`NewsArticle` JSON-LD, Open Graph, XML sitemaps).
- **Audience Retention:** Provide quick article previews, bookmarks, trending topic pivots, and most-read rankings to encourage repeat visits.
- **Editorial Efficiency:** Minimize manual research and first-draft overhead via scheduled US trend discovery and AI-assisted text generation, while preserving 100% human editorial control.
- **Brand Integrity:** Maintain original, credible, properly attributed content with zero scraped or AI-fabricated celebrity imagery.

### 1.2 Content Niche

- Celebrity News
- Hollywood
- Music & Artists
- Pop Culture
- Celebrity Fashion
- Movies & Television
- Awards & Events
- Celebrity Profiles

---

## 2. Reference Experience Analysis (`trendingamerican.com`)

Analysis of publicly accessible behavior on `trendingamerican.com` highlights several effective digital-media patterns:

1. **Card-and-Grid Discovery Feed:** High-contrast visual cards with punchy headlines, lead photography, and concise summaries optimized for rapid scanning.
2. **Real-Time Trend Alignment:** Prominent surfacing of what audiences are actively searching for in the US, paired with horizontal keyword/topic tagging so readers can pivot across related stories.
3. **Bite-Sized Reading Signals:** Clear read-time indicators (e.g., "2 min read") and clean top-level navigation.

**Trendline Differentiation & Boundaries:**

- Trendline **will not** copy source code, branding, copyrighted images, articles, or exact visual layouts.
- Trendline improves upon standard viral-news feeds by introducing a **3-stage reading flow** (Feed -> Accessible Quick Preview Modal -> Full SEO Article) that respects the user's scroll position and avoids clickbait pagination traps.

---

## 3. Target Personas

| Persona                | Role                         | Primary Goals                                                                                                                               |
| :--------------------- | :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| **Casual Reader**      | Unauthenticated US visitor   | Browse trending celebrity stories, preview articles quickly, search topics, bookmark locally, share links.                                  |
| **Premium Subscriber** | Authenticated paying member  | Read premium-gated celebrity profiles/deep-dives, enjoy ad-free reading, sync bookmarks across devices.                                     |
| **Editor**             | Authenticated staff member   | Review AI-assisted or manual drafts, edit rich text, verify sources/attribution, upload & approve images, publish/unpublish.                |
| **Administrator**      | Authenticated platform owner | All Editor capabilities + manage categories, celebrities, automation schedules, AI usage/models, users, subscriptions, and system settings. |

---

## 4. Public Website Requirements (Three-Stage Reading Experience)

### 4.1 Stage 1 — Discovery Feed

- **Featured Celebrity Stories:** Hero/spotlight section for top editorial picks.
- **Latest News:** Chronological feed of recently published articles with cursor-based "Load More" pagination.
- **Trending Topics:** Real-time US trending topic pills/chips linking to filtered discovery views.
- **Category Navigation:** Clean top navigation bar covering core entertainment verticals.
- **Article Cards:** Approved photograph (16:9 / 4:3 responsive WebP), category badge, headline, short summary, read-time estimate, and publish timestamp.
- **Most-Read Stories:** Sidebar/module ranked by recent view metrics.
- **Search:** Keyword search across headlines, summaries, celebrities, and tags.
- **Bookmarks & Sharing:** One-click bookmarking (`localStorage` for guests, database-synced for authenticated users) and native/clipboard share actions.
- **Advertisement Placements:** Non-intrusive, clearly labeled ad slots (e.g., feed-inline, sidebar) hidden for premium subscribers.

### 4.2 Stage 2 — Quick Article Preview

- Clicking a news card opens an **accessible preview modal/drawer**.
- **Displayed Content:** Approved lead photograph, headline, category, author/date, read time, and partial article preview (e.g., first 2–3 paragraphs).
- **Actions:** Prominent **"Read Full Article"** (`Read More`) CTA button, bookmark/share buttons, and an optional direct link to the permanent URL.
- **UX & Accessibility:**
  - Preserves exact feed scroll position when closed.
  - Full keyboard navigation (`Tab` focus trap, `Escape` to close) and mobile swipe/touch support.
  - Proper ARIA attributes (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`).

### 4.3 Stage 3 — Full Article

- **SEO-Friendly Permanent URL:** `/articles/[slug]` (server-rendered via Next.js App Router so search engines and direct visitors receive complete HTML immediately).
- **Content & Metadata:** Complete article body, author & publication/update timestamps, image captions and attribution, cited source references, and celebrity/category tags.
- **Engagement & Monetization:** Related articles module, non-intrusive ad placements, and a **Premium Membership** promotion banner (or inline paywall gate for `isPremium: true` articles).
- **UX Integrity:** Never force multi-page slideshows or unnecessary page transitions solely to inflate ad impressions.

---

## 5. Admin Portal Requirements

The Admin Portal (`/admin/*`) is the primary editorial and operational control center. **Administrators and Editors must be able to create, edit, upload media for, and publish articles completely manually without any AI service enabled.**

### 5.1 Core Editorial Modules

- **Dashboard Overview:** Quick stats (published count, drafts awaiting review, today's views, active jobs, AI token/cost summary).
- **Manual Article Creation & Management:** Filterable table of all articles (`draft`, `in_review`, `approved`, `published`, `archived`), optimistic concurrency protection, soft delete/archive.
- **Rich-Text Article Editor:** Built with **Tiptap** (headings, lists, blockquotes, links, inline approved media, embeds/callouts, word count & read-time calculation).
- **Article Preview:** Live preview matching Stage 2 (modal) and Stage 3 (full article) layouts before publishing.
- **Editorial Review:** Side-by-side/inline review workflow with approval/rejection notes, source verification checklist, and version history rollback.

### 5.2 Media & Taxonomy Modules

- **Manual Media Uploads & Library:** Upload images directly to private `media-drafts` storage; auto-optimize via Sharp; add alt text, caption, and attribution/credit; promote to public `media-assets` upon approval.
- **Celebrity Management:** CRUD for celebrity profiles (name, slug, bio, primary niche, headshot reference, aliases for trend matching).
- **Category Management:** CRUD for content verticals (name, slug, description, display order, active status).

### 5.3 Discovery, Automation & Operations Modules

- **News Discovery & Trending Topics:** View ingested Google Trends US & RSS items, relevance scores, and one-click "Create Draft" (manual or AI-assisted).
- **Automation Settings:** Configure discovery intervals, enabled RSS sources, AI provider (`mock` vs `anthropic`), model selection, and daily token/cost caps.
- **Job Execution History:** View Agenda job statuses, durations, item counts, and error logs.
- **AI Usage Monitoring:** Track requests, input/output tokens, estimated USD cost, and provider breakdowns.
- **User & Subscription Management:** Manage user roles (`reader`, `subscriber`, `editor`, `admin`), account status, and simulated subscription states.
- **Analytics Overview:** Top articles by views, shares, bookmarks, and category performance.
- **System Settings:** Centralized branding configuration (site name, tagline, logo URL, primary colors, domain) and feature flags.
- **Audit History:** Immutable log of editorial and administrative actions (who changed what and when).

---

## 6. MVP Scope & Constraints

| In Scope (MVP)                                           | Out of Scope (Explicitly Excluded)                   |
| :------------------------------------------------------- | :--------------------------------------------------- |
| Public 3-stage celebrity news website                    | Telegram integration                                 |
| Full manual CMS (no AI required)                         | Automated image discovery or scraping/downloading    |
| Manual image upload + Sharp + Cloudflare R2              | AI-generated celebrity photographs                   |
| Text-only AI research & draft generation (Claude + Mock) | Real payment processing (Stripe/PayPal live charges) |
| Daily US news discovery (Google Trends US + RSS)         | Live Google AdSense script integration               |
| Human editorial review & approval workflow               | Paid photography APIs (Getty, Shutterstock, etc.)    |
| Simulated ad placements & subscription checkout demo     | Production VPS deployment & mobile apps              |

---

## 7. Non-Functional Requirements

- **Security:** Authoritative backend RBAC, `HttpOnly` session cookies, strict input validation (Zod), no client access to MongoDB or R2 credentials, private drafts/media never exposed on public endpoints.
- **Performance:** SSR/ISR for public pages, WebP-optimized images via R2/CDN, lean MongoDB queries with targeted indexes.
- **Reliability:** Persistent Agenda job queue, optimistic concurrency on article edits, graceful fallback to `MockAIProvider` when AI keys are absent or disabled.
- **Maintainability:** TypeScript monorepo with shared schemas/types, centralized branding, zero duplicated business logic.
