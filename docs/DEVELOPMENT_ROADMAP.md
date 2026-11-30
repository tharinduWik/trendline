# Trendline — Incremental Development Roadmap

**Phase:** 00C — Security, Reliability, Quality Assurance & Implementation Roadmap  
**Rule:** Execute phases sequentially. Manual CMS functionality (Phases 01–06) must be fully operational before introducing live AI automation (Phases 07–09). Do not start multiple major phases simultaneously.

---

## Phase Overview

### Phase 01 — Project Foundation

- **Scope:** Initialize TypeScript npm workspaces monorepo (`packages/shared`, `packages/config`, `packages/database`, `packages/domain`), linting/formatting, Zod env/branding/demo controls, MongoDB Atlas connection, Cloudflare R2 client, health/readiness endpoints, and standardized dev ports (Web `3000`, API `4000`, Worker independent process).
- **Dependencies:** None (Phase 00A–00D docs approved).
- **Deliverables:** Root `package.json`, `tsconfig.base.json`, `packages/*`, `apps/api` skeleton, `apps/web` skeleton, `apps/worker` skeleton, `.env.example`.
- **Acceptance Criteria:** `apps/web` (`3000`) proxies `/api/*` to `apps/api` (`4000`); `/api/v1/health` returns `200`; `tsc`, `lint`, and build pass.
- **Required Tests:** Config validation unit tests; opt-in MongoDB & R2 connectivity smoke test.
- **Risks & Evidence:** Verify Node.js `v26.13.1` compatibility with `sharp`, `better-auth` (ESM), `mongoose`, and `agenda`; record `tsc`, `build`, and `/health` output.

### Phase 02 — Branding & Design System

- **Scope:** Implement Trendline visual identity, typography, design tokens, centralized `brand.config`, public layout shell, and distinct newsroom admin shell.
- **Dependencies:** Phase 01.
- **Deliverables:** `apps/web/src/components/ui/*` (shadcn/ui), public header/footer, admin sidebar shell, theme tokens.
- **Acceptance Criteria:** Responsive mobile/tablet/desktop shells with zero generic SaaS clutter; centralized branding updates reflect across UI.
- **Required Tests:** Component render tests (Vitest) + Playwright responsive viewport check.
- **Risks & Evidence:** Avoid layout shift in header/nav; attach build + Playwright screenshot/check logs.

### Phase 03 — Database & Authentication

- **Scope:** Implement all Mongoose models/indexes (`packages/database`), Better Auth (`better-auth` + `@better-auth/mongo-adapter` on `apps/api`), independent `role` vs `subscription` separation, RBAC middleware, and login/register UI.
- **Dependencies:** Phase 01, Phase 02.
- **Deliverables:** `packages/database/src/models/*`, `apps/api/src/modules/auth/*`, `/login` & `/register` pages, seed script for initial admin/categories.
- **Acceptance Criteria:** Auth cookies are `HttpOnly; SameSite=Lax`; RBAC blocks unauthorized `/admin/*` access (`401`/`403`); simulated subscriptions cannot escalate roles.
- **Required Tests:** Supertest auth/RBAC/privilege-escalation integration suite (positive + negative).
- **Risks & Evidence:** Atlas M0 connection pool cap (`maxPoolSize`); record passing auth integration suite.

### Phase 04 — Manual CMS

- **Scope:** Implement `MANUAL` article creation, Tiptap rich-text editor, autosave, optimistic concurrency (`version`), 10-state editorial machine (excluding scheduled auto-publish until Phase 09), immutable `publishedVersion` separation, `article_versions`, `editorial_reviews`, text-only publish, reviewed corrections, unpublish, and `audit_logs` in `packages/domain` + `apps/api`.
- **Dependencies:** Phase 03.
- **Deliverables:** `packages/domain/src/articles/*`, `apps/api/src/modules/articles/*`, `editorial/*`, `taxonomies/*`; `apps/web/src/app/admin/articles/*`, `/admin/categories`, `/admin/celebrities`.
- **Acceptance Criteria:** Admin can create, edit, review, approve, publish (text-only), correct (via review), unpublish, and archive articles with **zero AI dependencies**.
- **Required Tests:** State machine unit tests, Supertest `409 Conflict`, stale approval, unapproved revision, & XSS sanitization tests.
- **Risks & Evidence:** ProseMirror JSON sanitization edge cases; record passing CMS tests.

### Phase 05 — Manual Media Management

- **Scope:** Implement `POST /admin/media/upload` (magic-byte check, 10 MB limit, 100 MP decompression guard, bounded-concurrency Sharp variants), R2 `media-drafts` signed preview URLs, rights verification form, explicit public library promotion (`v{assetVersion}` keys), media-validated article publishing, revocation/takedown, and safe delete.
- **Dependencies:** Phase 04.
- **Deliverables:** `packages/domain/src/media/*`, `apps/api/src/modules/media/*`, `apps/web/src/app/admin/media/*`, Tiptap media picker integration.
- **Acceptance Criteria:** Unverified media cannot be approved or published; published/draft/retained-version media cannot be deleted (`409`); draft previews expire and require auth.
- **Required Tests:** Sharp/magic-byte unit tests, Supertest upload failure, partial R2 failure, media deletion race, & media-dependent publishing tests.
- **Risks & Evidence:** Windows Node 26 `sharp` binary compatibility; record upload/promotion test results.

### Phase 06 — Public Website

- **Scope:** Implement 3-stage reading experience: Stage 1 Discovery Feed (featured, latest, most-read, trending pills, categories, search, bookmarks/share), Stage 2 accessible Quick Preview Modal (scroll preserved, keyboard/mobile), Stage 3 Full Article (`/articles/[slug]` reading `publishedVersion`), cache invalidation hooks, and celebrity/category pages.
- **Dependencies:** Phase 04, Phase 05.
- **Deliverables:** `apps/api/src/modules/public/*`, `apps/web/src/app/(public)/*`.
- **Acceptance Criteria:** Unpublished drafts/private media never appear publicly; modal preserves feed scroll and supports `Escape`/focus trap; E2E manual publishing + public reading verified.
- **Required Tests:** Supertest public isolation, search & cursor pagination tests; Playwright 3-stage reading, E2E publishing, & accessibility tests.
- **Risks & Evidence:** `$text` search relevance tuning; record E2E & Lighthouse/a11y checks.

### Phase 07 — News Discovery

- **Scope:** Implement `TrendDiscoveryProvider` (`MockTrendDiscoveryProvider` + `GoogleTrendsAndRssProvider`), celebrity alias matching, `normalizedHash` deduplication, opportunity ranking, and `/admin/discovery` UI.
- **Dependencies:** Phase 04, Phase 06.
- **Deliverables:** `apps/api/src/modules/discovery/*`, `apps/worker/src/jobs/discoverTrends.ts`, `/admin/discovery`.
- **Acceptance Criteria:** "Discover Latest News" populates `trending_topics` without duplicates or fabricated metrics; RSS fallback works if Trends is unavailable.
- **Required Tests:** Deduplication & ranking unit tests; Supertest discovery endpoint & fallback tests.
- **Risks & Evidence:** Google Trends US endpoint rate limits; record mock + RSS fallback test runs.

### Phase 08 — Claude Text Intelligence

- **Scope:** Implement `AIProvider` (`MockAIProvider` + `AnthropicClaudeProvider` with Web Search), 3-stage pipeline (Research -> Zod-validated Draft + 3–5 image search terms -> Quality Validation), prompt-injection delimiters, and `/admin/articles/[id]` AI/image-search sidebars.
- **Dependencies:** Phase 07.
- **Deliverables:** `apps/api/src/modules/ai/*`, `MockAIProvider`, `AnthropicClaudeProvider`, AI-assisted draft flow & image search suggestion panel.
- **Acceptance Criteria:** Demo mode runs at `$0.00`; AI drafts always land in `DRAFT`/`PENDING_REVIEW` and cannot publish without human approval.
- **Required Tests:** AI output Zod validation, prompt-injection defense, and `MockAIProvider` integration tests.
- **Risks & Evidence:** Schema drift in LLM JSON output; record strict Zod validation test logs.

### Phase 09 — Scheduled Automation

- **Scope:** Implement `apps/worker` Agenda scheduler (`8:00 AM America/New_York`, max 10/day), scheduled article publication (`SCHEDULED -> PUBLISHED` via `packages/domain`), job locking + `job.touch()` renewal, durable `idempotencyKey`, retries/backoff, graceful shutdown, `job_runs` history, cancellation, and persistent atomic `ai_budgets` (`microUsd` daily/monthly limits + stale reservation recovery).
- **Dependencies:** Phase 07, Phase 08.
- **Deliverables:** `apps/worker/src/agenda.ts`, `packages/domain/src/budgets/*`, `apps/api/src/modules/jobs/*`, `/admin/automation` (settings, job history, AI cost dashboard).
- **Acceptance Criteria:** Scheduled publication is operational; worker recovers cleanly on restart; budget cap blocks overshoot; manual CMS remains unaffected if worker stops.
- **Required Tests:** Retry/backoff, worker crash recovery, `ai_budgets` overspending, duplicate article prevention, and cancellation tests.
- **Risks & Evidence:** Agenda lock recovery timing on Atlas M0; record worker lifecycle test output.

### Phase 10 — Monetization Demonstration

- **Scope:** Implement **Trendline Free** vs **Trendline Plus**, clearly labeled ad placeholders (hidden for Plus), server-side `isPremium` content gating, and simulated checkout/cancel flows.
- **Dependencies:** Phase 06.
- **Deliverables:** `apps/api/src/modules/subscriptions/*`, `/pricing` & `/account/subscription` UI, ad placeholder components.
- **Acceptance Criteria:** Unauthorized requests never receive full premium article bodies; simulated upgrade unlocks ad-free & premium reading.
- **Required Tests:** Supertest server-side gating tests (`reader` vs `subscriber`); Playwright simulated upgrade E2E.
- **Risks & Evidence:** Accidental leakage via Next.js serialized RSC props; verify SSR HTML contains excerpt only when unauthenticated.

### Phase 11 — SEO & Analytics

- **Scope:** Implement canonical URLs, dynamic OG/Twitter metadata, `NewsArticle` JSON-LD, `/sitemap.xml`, `/robots.txt`, demo `noindex` guard, Core Web Vitals optimization, and GA4/GSC config hooks.
- **Dependencies:** Phase 06, Phase 10.
- **Deliverables:** Next.js `metadata` exports, `sitemap.ts`, `robots.ts`, JSON-LD component.
- **Acceptance Criteria:** Valid `NewsArticle` JSON-LD on Stage 3 pages; demo mode emits `noindex`; Lighthouse SEO/Performance targets verified.
- **Required Tests:** Vitest JSON-LD/sitemap tests; Playwright metadata & `noindex` assertions.
- **Risks & Evidence:** CLS from ad placeholders/images; record Lighthouse & metadata test outputs.

### Phase 12 — Final QA & MVP Release

- **Scope:** Full regression E2E suite, security audit (OWASP checks, secret scan, RBAC audit), accessibility audit, performance/CWV check, Atlas backup/restore drill, and MVP demo script preparation.
- **Dependencies:** Phases 01–11.
- **Deliverables:** Completed QA sign-off report, verified backup/restore log, release-ready `main` branch.
- **Acceptance Criteria:** All Phase 01–11 quality gates green; zero critical/high security findings; demo mode verified end-to-end.
- **Required Tests:** Full `vitest`, `supertest`, and `playwright` suite + `npm.cmd audit` + `tsc` + `lint` + `build`.
- **Risks & Evidence:** Document any deferred items or environment-specific limitations transparently.
