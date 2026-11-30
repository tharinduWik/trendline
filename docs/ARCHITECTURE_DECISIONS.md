# Trendline — Architecture Decisions & Trade-offs

This document records key architectural decisions (ADRs), trade-offs, assumptions, and open questions resolved or deferred during Phase 00A.

---

## ADR-001: Runtime & Node.js LTS Target

- **Context:** Local development runs on Windows with Node.js `v26.13.1` and npm `11.20.0`. As of October 28, 2026, Node.js 26 ("Lithium") is the current Active LTS (EOL April 2029), while Node.js 24 ("Krypton") is Maintenance LTS (EOL April 2028).
- **Decision:** Target **Node.js 26.x LTS** (`>=24.0.0 <27.0.0`) across local dev and future Docker containers, and use built-in `node:crypto` (`scrypt`) instead of native C++ password addons (`bcrypt`).
- **Trade-off:** Minimizes Windows native build issues; `sharp` remains the only native dependency and will be verified during Phase 00B scaffolding (with Node 24 LTS as fallback if needed).

## ADR-002: Modular Monolith + Independent Worker (No Microservices / No Redis)

- **Context:** The platform needs a public SSR site, a rich admin CMS, REST APIs, and scheduled background jobs, while remaining low-cost and deployable on a single VPS.
- **Decision:** Use a TypeScript npm workspaces monorepo with `apps/web` (Next.js App Router), `apps/api` (Express.js modular monolith), and `apps/worker` (Agenda backed by MongoDB).
- **Trade-off:** Eliminates Redis, Kafka, and microservice network overhead. If background throughput grows post-MVP, `apps/worker` can be scaled independently or migrated to BullMQ + Redis without changing `apps/api` contracts.

## ADR-003: Better Auth on Express vs. Custom Session Auth

- **Context:** We need one authoritative, OWASP-compliant authentication system across Next.js SSR, browser XHR, and the Express REST API, supporting session rotation, revocation, CSRF protection, and login rate limiting.
- **Decision:** Adopt **Better Auth** (`better-auth` + `@better-auth/mongo-adapter`) mounted on `apps/api` (`/api/auth/*`) using ESM and sharing the MongoDB client, proxied same-origin through Next.js `/api/*` rewrites. Keep authorization `role` strictly independent of `subscriptions` entitlements.
- **Trade-off:** Requires ESM configuration in `apps/api` and verification with Node 26 during Phase 01, but avoids maintaining custom password hashing, session rotation, and rate-limiting security code. (Documented fallback: custom `scrypt` + opaque MongoDB sessions if ESM/runtime incompatibilities arise.)

## ADR-004: Two-Bucket Cloudflare R2 Media Promotion Flow

- **Context:** Unpublished celebrity photos must never be publicly accessible, and MongoDB Atlas M0 cannot store image binaries.
- **Decision:** Upload raw images to `apps/api` -> optimize with `sharp` into WebP (`thumb`, `card`, `hero`) -> store in private `media-drafts` bucket -> copy to public `media-assets` bucket upon editorial approval/publish.
- **Trade-off:** Adds a brief S3 copy step during publish, but guarantees zero leaked draft imagery and keeps public CDN URLs immutable.

## ADR-005: MongoDB `$text` Search vs. Atlas Search (`$search`)

- **Context:** Trendline runs on MongoDB Atlas Free Tier (M0, 512 MB storage).
- **Decision:** Use standard MongoDB weighted `$text` indexes on `articles` for MVP search.
- **Trade-off:** Standard `$text` lacks fuzzy typo tolerance compared to Atlas Search, but requires zero extra index memory/limits on M0 and can be swapped behind the search service interface later.

## ADR-006: `AIProvider` Abstraction & `MockAIProvider` Default

- **Context:** MVP development must work at zero cost without paid Anthropic API calls, while supporting Claude + Web Search when enabled.
- **Decision:** Define a strict `AIProvider` interface in `apps/api` / `apps/worker` with `MockAIProvider` (deterministic fixtures) and `AnthropicClaudeProvider`, controlled by `automation_settings.aiProvider`.
- **Trade-off:** Ensures full end-to-end testing and manual CMS usage even when offline or without API credits.

## ADR-007: 10-State Editorial Machine & Version-Locked Approval

- **Context:** Phase 00B requires distinct states for discovery, AI research, human review, requested changes, scheduling, corrections, and archiving, with strict guarantees that AI drafts never publish unapproved and post-approval edits invalidate approval.
- **Decision:** Enforce a 10-state machine (`DISCOVERED` through `ARCHIVED`) in `apps/api` with `approvedVersion` locked to `article.version`. Any edit to an `APPROVED`/`SCHEDULED` article resets it to `DRAFT` and clears `approvedVersion`.
- **Trade-off:** Slightly more complex transition logic than a 5-state draft/publish flow, but eliminates stale-approval publishing races.

## ADR-008: Conservative Pre-Flight AI Budget Reservation

- **Context:** Concurrent Agenda jobs and retries could overshoot a daily spending limit if costs are only checked after API responses return.
- **Decision:** Reserve worst-case estimated call cost (`inFlightReservedUsd`) before invoking `AnthropicClaudeProvider` and reconcile with actual token + web search costs on completion.
- **Trade-off:** May occasionally defer a job near the end of the daily budget, but guarantees hard spending caps are respected.

## ADR-009: Same-Origin Proxy, CSRF Defense & Upload Hardening

- **Context:** Browser cookies must remain secure without CORS wildcards, and image uploads are a common attack vector (MIME spoofing, decompression bombs).
- **Decision:** Proxy `/api/*` through Next.js same-origin rewrites, enforce `SameSite=Lax` + `Origin`/`Referer` checks on state-changing requests, validate upload magic bytes, and cap Sharp `limitInputPixels` at 100 MP (`10 MB` max file size).
- **Trade-off:** Adds a small memory/header check per upload in `apps/api`, but eliminates cross-origin cookie friction and image-bomb DoS risks.

## ADR-010: Extensible Trendline Free / Plus Monetization & Demo `noindex`

- **Context:** MVP requires simulated subscriptions and ad placeholders while preparing for future Stripe/AdSense without leaking demo pages to search engines.
- **Decision:** Gate `Trendline Plus` content server-side via `SubscriptionService` (`SimulatedBillingProvider` in MVP) with `Cache-Control: private, no-store` isolation, and emit `noindex, nofollow` whenever `APP_ENV !== "production" || DEMO_MODE === true`.
- **Trade-off:** Requires explicit production flags at launch, which safely prevents accidental indexing or leakage of demo/placeholder articles.

## ADR-011: Shared `packages/domain` Workspace

- **Context:** Both `apps/api` and `apps/worker` must execute article generation, publishing, media promotion, and AI budget enforcement without duplicating business logic or creating circular dependencies.
- **Decision:** Introduce `packages/domain` (`apps/api` & `apps/worker` -> `packages/domain` -> `packages/database` -> `packages/config` -> `packages/shared`). `apps/web` never imports `packages/domain`.
- **Trade-off:** Adds one workspace package, cleanly eliminating API/worker logic drift.

## ADR-012: Immutable `publishedVersion` & Non-Expiring Published Revisions

- **Context:** Editing or correcting a live article must never mutate the public site before human approval, and published revisions must not be lost to TTL expiration.
- **Decision:** Separate `publishedVersion` from draft `version`, store full snapshots in `article_versions` with `expiresAt: null` for published/approved revisions, and require `PENDING_REVIEW` -> `APPROVED` before updating `publishedVersion`.
- **Trade-off:** Slightly larger `article_versions` storage footprint, mitigated by expiring only unreferenced draft snapshots.

## ADR-013: Persistent Atomic `microUsd` AI Budgets

- **Context:** In-memory budget reservations are lost on worker crash, and floating-point USD math causes rounding drift.
- **Decision:** Store daily and monthly budgets in MongoDB `ai_budgets` using integer `microUsd` (`1 USD = 1,000,000`) with `expiresAt` BSON `Date` reservations for automatic crash recovery.
- **Trade-off:** Adds one atomic MongoDB `findOneAndUpdate` per AI stage, guaranteeing strict spending caps across concurrent processes.

---

## Unresolved Decisions & Blockers (Pre-Phase 01)

1. **R2 Public CDN Domain:** Confirm whether `media-assets` will use a custom Cloudflare domain (e.g., `media.trendline.example`) or the default `r2.dev` public URL during local/MVP testing.
2. **Authoritative US RSS Feed List:** Finalize the initial list of terms-compliant US entertainment RSS feeds to seed in `automation_settings` (Phase 07).
3. **Node 26 Runtime Verification:** Confirm `sharp`, `better-auth` (ESM), `mongoose`, and `agenda` install and initialize cleanly under Node.js `v26.13.1` on Windows during Phase 01 scaffolding (fallback: Node 24 LTS).
4. **Local `.env` Credentials:** MongoDB Atlas (`media_db`) and Cloudflare R2 (`media-drafts`, `media-assets`) credentials must be provisioned locally by the user before live connectivity smoke tests in Phase 01.
