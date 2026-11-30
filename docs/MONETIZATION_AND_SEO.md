# Trendline — Monetization & SEO Architecture

**Phase:** 00C — Security, Reliability, Quality Assurance & Implementation Roadmap  
**Scope:** Configurable membership tiers (MVP simulated), ad placeholder strategy, US organic search & Google Discover readiness, and analytics integration points.

---

## 1. Monetization Architecture (MVP Simulated)

### 1.1 Configurable Membership Levels

| Feature                           | **Trendline Free**                    | **Trendline Plus**             |
| :-------------------------------- | :------------------------------------ | :----------------------------- |
| **Regular Celebrity News**        | Full access (Stages 1, 2, 3)          | Full access (Stages 1, 2, 3)   |
| **Display Advertisements**        | Shown (labeled placeholders in MVP)   | **Ad-free reading experience** |
| **Premium Articles & Deep-Dives** | Preview excerpt + upgrade prompt      | **Full access**                |
| **Bookmarks**                     | Local (`localStorage`) + account sync | Account sync across devices    |

### 1.2 MVP Boundaries & Server-Side Enforcement

- **Simulated Flows Only:** Checkout (`/me/subscription/simulate`) and cancellation (`/me/subscription/cancel`) update `subscriptions` (`isSimulated: true`) and log `payment_events` without collecting payment cards or calling Stripe/PayPal.
- **Placeholder Ads Only:** Ad slots render clearly labeled, non-intrusive containers (`Advertisement — Demo Slot`) with fixed aspect ratios (preventing Cumulative Layout Shift / CLS). Live Google AdSense scripts are **not** activated in MVP.
- **Server-Side Gating & Cache Isolation:** `GET /api/v1/public/articles/:slug` and Next.js SSR props check the authenticated user's active `Trendline Plus` entitlement on the server. Unauthorized responses **never** include full `bodyHtml`, `bodyJson`, search snippets, or serialized RSC premium text. Authenticated or `Trendline Plus` responses emit `Cache-Control: private, no-store` and `Vary: Cookie` so CDNs/server caches never serve premium content to unauthenticated users.
- **Immediate Cache Invalidation:** Publication, approved corrections, access-level (`isPremium`) changes, and unpublishing immediately trigger Next.js `revalidatePath` / `revalidateTag` invalidation.
- **Demo/Production Isolation:** Simulated subscriptions and `isDemo: true` content are blocked from appearing when `APP_ENV === "production"`.
- **Future Payment Extension Points:** `SubscriptionService` isolates entitlement checks (`hasPlusAccess(user)`) from billing providers (`SimulatedBillingProvider` now; `StripeBillingProvider` + verified webhook handler post-MVP).

---

## 2. SEO & Audience Acquisition Architecture

### 2.1 Technical SEO (Next.js App Router)

- **Server-Rendered Pages:** Stage 3 full articles (`/articles/[slug]`), category archives (`/categories/[slug]`), and celebrity profiles (`/celebrities/[slug]`) render complete HTML on the server.
- **Canonical URLs & Dynamic Metadata:** Every public route emits `<link rel="canonical">`, `<title>`, `<meta name="description">`, Open Graph (`og:title`, `og:description`, `og:image`, `article:published_time`), and Twitter Card tags.
- **`NewsArticle` Structured Data (JSON-LD):** Full article pages embed schema.org `NewsArticle` JSON-LD with `headline`, `datePublished`, `dateModified`, `author`, `publisher` (Trendline), and `image` (cover `>= 1200px` wide when available)—never leaking gated `isPremium` body text.
- **XML Sitemaps & `robots.txt`:** Dynamic `/sitemap.xml` (published articles, categories, celebrities) and `/robots.txt` served from `apps/web`.
- **Demo `noindex` Guard:** Whenever `APP_ENV !== "production" || DEMO_MODE === true`, responses set `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">` so demo content is never indexed.

### 2.2 Content, Performance & Analytics

- **Authentic Signals:** Accurate `publishedAt` and `lastCorrectedAt`/`updatedAt` timestamps, real author attribution, internal links (celebrity profiles, categories, related articles), and descriptive `altText`.
- **Core Web Vitals & Discover Readiness:** Responsive WebP `<Image>` with explicit `width`/`height` (low CLS), lazy-loading below-the-fold images, priority loading on hero cover images (`1600px` max width), and restrained animations.
- **Analytics Integration Points:** Config-driven hooks (`NEXT_PUBLIC_GA4_MEASUREMENT_ID`, Google Search Console verification meta tag) that remain dormant when unset in local/demo environments.
- **Honest Expectations:** Trendline prioritizes original, fast, reader-first journalism; it does **not** guarantee search rankings, Google Discover inclusion, or AdSense approval.
