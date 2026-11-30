# Trendline — Final Architecture Review (Phase 00D)

**Status:** Approved for Phase 01 Implementation  
**Scope:** Critical review of Phase 00A–00C architecture, targeted corrections, remaining risks, and Phase 01 readiness.

---

## 1. Identified Issues & Applied Corrections

| #   | Area                       | Issue Identified                                                                                                         | Correction Applied                                                                                                                                                               |
| :-- | :------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Authentication**         | Custom opaque session auth lacked an established library; roles/entitlements needed strict separation.                   | Adopted **Better Auth** (`better-auth` + `@better-auth/mongo-adapter`) on `apps/api` (with documented `scrypt` fallback); decoupled `role` from `subscriptions`.                 |
| 2   | **Shared Domain Logic**    | `apps/api` owned business logic while `apps/worker` also needed publishing, AI generation, media promotion, and budgets. | Added `packages/domain` shared by `apps/api` and `apps/worker` (`apps/web` isolated).                                                                                            |
| 3   | **Versioning & Publish**   | Single mutable `articles` doc risked draft edits leaking live or losing published history to 90-day TTL.                 | Separated `publishedVersion` from draft `version`; `article_versions` stores full snapshots with `expiresAt: null` for published/approved revisions; corrections require review. |
| 4   | **Media Reliability**      | Rights verification vs public visibility was conflated; MIME types assumed WebP; Sharp concurrency unbounded.            | Separated `rightsVerificationStatus` from `libraryVisibility`; immutable `v{assetVersion}` R2 keys; actual MIME recording; `p-limit(2)` Sharp queue; takedown/CDN purge flow.    |
| 5   | **AI Budgets & Jobs**      | In-memory reservation could be lost on crash; float USD math risks drift; long jobs needed lock renewal.                 | Added persistent atomic `ai_budgets` collection using integer `microUsd`, `expiresAt` crash recovery, atomic `maxArticlesPerDay`, `job.touch()` renewal, and `idempotencyKey`.   |
| 6   | **Database & TTLs**        | `article_metrics.date` used a string TTL; `trending_topics` lacked cluster dedup and mixed signal/score naming.          | Enforced BSON `Date` for all TTL indexes; separated `observedSignals` from `editorialOpportunityScore`; added `clusterKey`.                                                      |
| 7   | **Public & Premium Cache** | Authenticated/premium responses lacked explicit cache-isolation headers and invalidation triggers.                       | Added strict public Zod DTO allowlists, `Cache-Control: private, no-store` + `Vary: Cookie`, and immediate Next.js cache revalidation on state changes.                          |
| 8   | **Backup & Recovery**      | Assumed Atlas M0 automatic backups.                                                                                      | Replaced with documented `mongodump`/`mongorestore` + R2 manifest sync and Phase 12 restoration drill.                                                                           |
| 9   | **Demo/Prod Separation**   | Needed independent controls for env, demo mode, and AI activation.                                                       | Separated `APP_ENV`, `DEMO_MODE`, and `AI_PROVIDER_ENABLED`; added `isDemo` flag and `noindex` guard.                                                                            |
| 10  | **News Intelligence**      | Exact hash dedup missed same-event variants; external URLs lacked SSRF guards.                                           | Added multi-signal `clusterKey` + title similarity dedup and HTTPS-only SSRF URL/redirect validation.                                                                            |
| 11  | **Roadmap & Ports**        | Scheduled publish & media-dependent E2E tests appeared before their prerequisites; dev ports needed standardization.     | Sequenced Phase 04 (text CMS) -> Phase 05 (media) -> Phase 06 (public E2E) -> Phase 09 (scheduled publish); standardized Web `3000`, API `4000`.                                 |
| 12  | **Testing & Rules**        | Missing explicit failure tests for stale approvals, cache leaks, crash recovery, and privilege escalation.               | Expanded `TESTING_STRATEGY.md` with all 12 risk tests and updated `AGENTS.md`.                                                                                                   |

---

## 2. Remaining Technical Risks

- **Node 26 Native/ESM Compatibility:** `sharp` prebuilds and Better Auth ESM integration on Windows + Node `v26.13.1` must be verified in Phase 01 (Node 24 LTS is the documented fallback).
- **Atlas M0 512 MB Ceiling:** Requires disciplined TTL pruning on operational collections and keeping `article_versions` retention bounded for unreferenced draft snapshots.
- **External Trend Source Volatility:** Google Trends US endpoints can rate-limit or change format; RSS fallback and `MockTrendDiscoveryProvider` mitigate development/demo disruption.

---

## 3. Unresolved Implementation Questions (For Phase 01–07)

1. Confirm Cloudflare R2 `media-assets` public URL format (`r2.dev` vs custom domain).
2. Finalize initial terms-compliant US entertainment RSS feed URLs prior to Phase 07.
3. Provision local `.env` credentials for Atlas (`media_db`) and R2 before running Phase 01 opt-in connectivity smoke tests.

---

## 4. Phase 01 Readiness Assessment

**Ready to Begin Phase 01.** All 14 architecture and engineering documents (`AGENTS.md` + 13 `docs/*.md`) are consistent, free of conflicting requirements, and provide clear boundaries for scaffolding the monorepo, shared packages, database/R2 clients, and health endpoints.
