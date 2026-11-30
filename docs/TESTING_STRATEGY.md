# Trendline — Testing & Quality Assurance Strategy

**Phase:** 00C — Security, Reliability, Quality Assurance & Implementation Roadmap  
**Tooling:** Vitest (unit & integration), Supertest (Express API HTTP tests), Playwright (E2E, responsive & accessibility checks)

---

## 1. Testing Principles & Isolation Rules

1. **Isolated Test Data Only:** Integration tests use a dedicated local test database or isolated test-prefixed collections/cleanup hooks—**never** delete or overwrite existing cloud `media_db` or production R2 data.
2. **Mock External Paid Services by Default:** All automated test suites run against `MockAIProvider` and `MockTrendDiscoveryProvider` (zero paid Anthropic calls). Live connectivity tests (`MongoDB`, `R2`) run only as opt-in smoke checks when explicitly invoked.
3. **Truthful Reporting:** No test or feature is marked passing unless the exact command was executed after the final edit and observed passing.
4. **Negative & Failure-Path Coverage:** Every critical workflow tests invalid inputs, unauthorized roles, concurrency conflicts, and external service failures.

---

## 2. Test Pyramid & Scope

| Layer                 | Tooling            | Location                                                 | Focus                                                                                                                                               |
| :-------------------- | :----------------- | :------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit Tests**        | Vitest             | `packages/*/src/**/*.test.ts`, `apps/*/src/**/*.test.ts` | Zod schemas, state machine guards, slug/read-time utils, ProseMirror sanitizer, budget math, Mock providers.                                        |
| **Integration Tests** | Vitest + Supertest | `tests/integration/*.test.ts`                            | Express routes, RBAC, session cookies, MongoDB queries/indexes, optimistic concurrency (`409`), media upload validation, idempotent publish.        |
| **E2E & A11y Tests**  | Playwright         | `tests/e2e/*.spec.ts`                                    | 3-stage public reading flow, admin manual CMS, media upload flow, simulated Trendline Plus paywall, mobile/desktop viewports, keyboard/ARIA checks. |

---

## 3. Required Test Coverage Matrix

| Area                            | Positive & Negative Test Cases                                                                                                                                                                                                                                                                                                                                   |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Connectivity (Opt-in Smoke)** | MongoDB Atlas ping & index verification; Cloudflare R2 put/head/delete on test prefix.                                                                                                                                                                                                                                                                           |
| **Auth & Authorization**        | Register/login/logout, invalid password (`401`), expired session (`401`), reader blocked from `/admin/*` (`403`), editor blocked from admin-only settings (`403`), CSRF origin check, **subscription privilege escalation** (simulated Plus never alters `role`).                                                                                                |
| **Manual CMS & Concurrency**    | Create `MANUAL` draft, autosave, Tiptap sanitization strips `<script>`/`<iframe>`, stale `version` returns `409 Conflict`, **stale approval** invalidated on edit, **unapproved published revisions** (unpublished edits never alter live `publishedVersion`).                                                                                                   |
| **Editorial & Publishing**      | Submit -> review -> approve (`approvedVersion` locked) -> **concurrent/idempotent publication**, AI article blocked from publishing without human approval (`403`/`409`), published correction requires review before replacing `publishedVersion`.                                                                                                              |
| **Media & Rights**              | Reject non-image magic bytes (`400`), reject `>10MB` (`413`), reject decompression bomb pixels, block approval without `attribution` & `verified` rights, private `media-drafts` signed URL auth check, **media deletion races** & retained-version protection (`409`), **partial R2 failures** & takedown purge.                                                |
| **Public Website & Security**   | Stage 1 feed, Stage 2 preview modal (scroll preserved, `Esc` closes), Stage 3 SEO URL; unpublished drafts return `404`; search & cursor pagination work; **premium content cache isolation** (`Cache-Control: private, no-store`, `Vary: Cookie`, no leaks in SSR/RSC/search/JSON-LD); **demo-to-production isolation** (`isDemo` blocked in prod).              |
| **AI & Automation**             | `MockAIProvider` Stage A/B/C Zod validation, prompt-injection & SSRF URL defense, **duplicate article generation** prevention (clustering + `idempotencyKey`), Agenda job retries & lock renewal, **AI budget overspending** (`ai_budgets` atomic `microUsd` caps), **worker crash recovery** (stale reservation reclaim), manual CMS works when AI/worker fail. |
| **Backup & Recovery**           | **Backup restoration** drill (`mongodump` / `mongorestore` + R2 manifest consistency check on isolated test DB).                                                                                                                                                                                                                                                 |
| **Responsive & Accessibility**  | Playwright checks on mobile (`375px`), tablet (`768px`), desktop (`1280px`); modal focus trap, keyboard navigation, image `alt` attributes, zero unexplained console errors.                                                                                                                                                                                     |

---

## 4. Phase Quality Gates

Every implementation phase (01–12) must pass before sign-off:

1. `tsc --noEmit` (strict TypeScript) passes across all workspaces.
2. Production build (`next build`, `tsc` for `api`/`worker`) succeeds.
3. ESLint & formatting checks pass.
4. Relevant unit, integration, and E2E tests pass.
5. Zero exposed secrets, zero unauthorized data leaks, zero unexplained browser console errors.
6. Architecture docs updated if contracts changed; untested items explicitly recorded.
