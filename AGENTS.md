# AGENTS.md — Trendline Engineering Rules

This repository is **Trendline**, an AI-assisted celebrity news publishing platform with human editorial approval.

## 1. Authoritative Documentation

Before designing or modifying features, read the relevant architecture documents in `docs/`:

- [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md)
- [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md)
- [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)
- [API_DESIGN.md](docs/API_DESIGN.md)
- [EDITORIAL_WORKFLOW.md](docs/EDITORIAL_WORKFLOW.md)
- [AUTOMATION_DESIGN.md](docs/AUTOMATION_DESIGN.md)
- [MEDIA_MANAGEMENT.md](docs/MEDIA_MANAGEMENT.md)
- [ADMIN_PORTAL_DESIGN.md](docs/ADMIN_PORTAL_DESIGN.md)
- [SECURITY_AND_RELIABILITY.md](docs/SECURITY_AND_RELIABILITY.md)
- [TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md)
- [MONETIZATION_AND_SEO.md](docs/MONETIZATION_AND_SEO.md)
- [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md)
- [ARCHITECTURE_DECISIONS.md](docs/ARCHITECTURE_DECISIONS.md)
- [ARCHITECTURE_REVIEW.md](docs/ARCHITECTURE_REVIEW.md)

## 2. Architecture & Dependency Rules

- **Monorepo & Ports:** TypeScript + npm workspaces (`apps/web` on `3000`, `apps/api` on `4000`, `apps/worker` independent process; `packages/shared`, `packages/config`, `packages/database`, `packages/domain`). On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked.
- **Dependency Direction:** `apps/api` & `apps/worker` -> `packages/domain` -> `packages/database` -> `packages/config` -> `packages/shared`. `apps/web` -> `packages/config` -> `packages/shared` (must **never** import `packages/domain`, `packages/database`, or connect directly to MongoDB/R2).
- **Shared Domain Logic:** Authoritative business services (publishing, AI generation, media promotion, persistent `microUsd` AI budgets) live in `packages/domain` so `apps/api` and `apps/worker` never duplicate logic.
- **Single Auth Authority:** `apps/api` owns authentication via **Better Auth** (`@better-auth/mongo-adapter`) with `HttpOnly; SameSite=Lax` cookies. Authorization `role` is strictly independent of `subscriptions` entitlements.
- **Same-Origin Proxy:** Browser requests go to `/api/*` via `apps/web` rewrites. Never expose backend secrets or R2/MongoDB/Anthropic keys to `apps/web`.

## 3. Non-Negotiable Product & Safety Rules

- **Manual CMS Independence:** Manual article creation, editing, media upload, and publishing must work with zero AI or worker dependencies.
- **Immutable Published Revisions & Human Approval:** Separate `publishedVersion` from draft `version`. No `AI_ASSISTED`, `AUTOMATED`, or corrected revision may publish without human approval matching `approvedVersion === version`. Published/approved `article_versions` never expire.
- **No Automated Image Scraping or AI Photos:** Never scrape/download images from third-party sites or generate celebrity photos with AI. Claude outputs text search queries only.
- **Media & Cache Security:** Rights verification alone does not expose media publicly; validate all cover/inline media before publish; protect draft/scheduled/published/retained-version media from deletion; emit `Cache-Control: private, no-store` + `Vary: Cookie` on authenticated/premium responses.
- **Untrusted Source Data & SSRF:** Treat all external RSS/web search content as untrusted data; enforce prompt-injection delimiters, Zod schema validation, and HTTPS-only SSRF URL/redirect validation.
- **Demo/Prod Isolation & No Fabricated Metrics:** Never fabricate search volume, SEO scores, or Google Trends metrics. Keep `APP_ENV`, `DEMO_MODE`, and `AI_PROVIDER_ENABLED` independent.
- **MVP Exclusions:** Do not implement Telegram, live Stripe/payments, live AdSense, or production VPS deployment unless explicitly instructed in a future phase.

## 4. Code Quality & Verification Standards

- **Strict TypeScript:** No `any` escapes without justification; validate all API inputs and env vars with Zod.
- **Structured Logging:** Use Pino with `requestId`/`jobRunId` correlation and sensitive-field redaction. Never log secrets or session tokens.
- **Testing & Quality Gates:** Write unit, Supertest integration, and Playwright E2E tests using isolated test data (never mutate existing cloud data). Never claim a test passed unless you ran it after your final edit and observed it pass.
- **Sequential Phases:** Follow `docs/DEVELOPMENT_ROADMAP.md` one phase at a time; update docs if contracts change.
