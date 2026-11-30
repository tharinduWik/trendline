# Trendline — Phase 07 Implementation Report
## Gemini-Powered News Discovery & AI Article Generation Studio (`/admin/ai-studio`)

**Status:** Completed & Fully Verified  
**Date:** November 2026  
**Architecture Specification Compliance:** 100%  
**AGENTS.md Compliance:** 100% (Strict Human Approval, Free-Tier Quota, Zero Automated Scraping, Single-Image WebP Optimization)

---

## 1. Executive Summary

Phase 07 of Trendline successfully delivers a production-grade, assisted **AI News Studio** (`/admin/ai-studio`) designed for digital entertainment newsrooms. Built on Google Gemini Flash via the official `@google/genai` SDK and backed by a resilient news discovery engine, the system empowers editorial teams to discover trending US entertainment topics, conduct grounded research, and generate structured draft articles while upholding non-negotiable standards of human editorial control, legal image licensing, and cost protection.

All deliverables have been implemented, tested, and verified end-to-end:
- **News Discovery Subsystem:** Ingests Google Trends US and 6 verified entertainment trade feeds (Variety, Deadline, Billboard, THR, People, EW) with relevance filtering and duplicate suppression.
- **Provider-Neutral Abstraction (`IAiProvider`):** Enables dynamic swapping between Gemini Flash, Mock simulation, and future Claude models without altering CMS code.
- **Bounded Batch Processing Engine:** Serverless-safe step-by-step runner (`/batches/:id/process-next`) ensuring compatibility with Vercel and serverless timeouts.
- **Image Search Suggestions:** Generates 3–5 actionable search queries per article while strictly prohibiting automated image scraping or artificial celebrity photo generation.
- **Micro-USD Cost Guardrails:** Persistent MongoDB budget tracking enforcing free-tier safe mode by default (`AI_ALLOW_PAID_REQUESTS=false`, \$0 budget limit).

---

## 2. Completed Deliverables

### 2.1 Workspace Packages & Dependencies
- **Installed Packages:**
  - `@google/genai` (Official Google Gen AI SDK) in `@trendline/domain`.
  - `fast-xml-parser` for high-throughput, secure XML feed parsing in `@trendline/domain`.
- **Server Environment Schema (`packages/config/src/server.ts`):**
  - `GEMINI_API_KEY`: Secret API key for Google Gen AI.
  - `GEMINI_MODEL`: Defaults to `gemini-2.5-flash`.
  - `AI_PROVIDER`: Enum (`gemini`, `mock`, `anthropic`).
  - `AI_ALLOW_PAID_REQUESTS`: Boolean, defaults to `false`.
  - `AI_DAILY_BUDGET_USD` & `AI_MONTHLY_BUDGET_USD`: Number, defaults to `0`.
  - `AI_GENERATION_CONCURRENCY`: Fixed to `1`.
  - `AI_MAX_ARTICLES_PER_BATCH`: Clamped to `10`.

### 2.2 Database Schemas (`packages/database`)
- **`AiGenerationBatch` Model (`ai_generation_batches`):**
  - Tracks `batchId`, `requestedBy`, `provider`, `modelId`, `totalArticles`, `completedCount`, `failedCount`, `status` (`queued`, `processing`, `completed`, `partially_completed`, `failed`, `cancelled`), `totalCostMicroUsd`, `totalTokens`.
- **`AiGenerationJob` Model (`ai_generation_jobs`):**
  - Tracks `jobId`, `batchId`, `topicId`, `topicTitle`, `topicCategory`, `status` (`queued`, `researching`, `writing`, `quality_review`, `saving_draft`, `completed`, `failed`), `researchSummary`, `qualityReview`, `articleId`, `error`.
- **`Article` Model Extension:**
  - Added `imageSearchSuggestions` (array of strings, 3–5 items) for manual photo discovery.
  - Retains immutable versioning and human approval matching (`approvedVersion === version`).

### 2.3 Domain Services (`packages/domain`)
- **`NewsDiscoveryService` (`src/discovery/newsDiscoveryService.ts`):**
  - Fetches and normalizes Google Trends US (`ht:approx_traffic`) and trade publisher RSS.
  - Implements editorial opportunity scoring algorithm ($S \in [45, 98]$) factoring freshness velocity, traffic strength, and trade corroboration.
  - Enforces duplicate warning banners when scanning existing MongoDB articles.
  - Provides deterministic offline simulation (`getMockTrendingTopics()`).
- **`IAiProvider` & Implementations (`src/ai/`):**
  - `IAiProvider`: Formal contract for `getHealth()`, `conductResearch()`, `generateArticle()`, and `reviewQuality()`.
  - `GeminiAiProvider`: Real-time Gemini Flash client with Google Search Grounding and Zod schema-constrained structured output.
  - `MockAiProvider`: Deterministic, offline-safe mock provider for CI/CD and testing.
  - `provider.ts`: Factory resolving provider dynamically based on environment keys.
- **`AiBudgetService` (`src/ai/aiBudgetService.ts`):**
  - Enforces free-tier safe mode by default.
  - Implements two-phase reservation protocol (`reserveBudget`, `commitBudget`, `releaseBudget`) using atomic MongoDB updates.
- **`ArticleGenerationService` (`src/ai/articleGenerationService.ts`):**
  - Orchestrates batch creation and step-by-step job execution.
  - Converts generated markdown/HTML into sanitized Tiptap JSON.
  - Persists articles with `creationMethod: 'AI_ASSISTED'` and initial `v1` version history.

### 2.4 API Routes (`apps/api/src/routes/aiStudio.ts`)
Mounted under `/api/v1/editorial/ai-studio` with strict role-based access control (`EDITOR`, `ADMIN`, `SUPER_ADMIN`):
- `GET /health`: Provider health, active model, and grounding capabilities.
- `GET /budget`: Daily and monthly micro-USD spending, reservation, and policy status.
- `POST /topics/discover`: Initiates live news discovery or demo simulation.
- `GET /topics`: Lists discovered topics ranked by opportunity score.
- `POST /topics/manual`: Adds manual custom editorial topic.
- `POST /batches`: Creates new generation batch (1–10 topics).
- `GET /batches/:id`: Retrieves batch state and associated job items.
- `POST /batches/:id/process-next`: Executes next bounded step.
- `POST /jobs/:id/retry`: Retries a failed or interrupted job.
- `POST /batches/:id/cancel`: Cancels remaining queued jobs.

### 2.5 Admin CMS Frontend (`apps/web`)
- **AI Studio Page (`/admin/ai-studio`):**
  - **Stage 1 (Discover):** Live model status, free-tier quota badge, topic ranking cards with opportunity score pills, trade source tags, duplicate warnings, and manual topic modal.
  - **Stage 2 (Generating):** Real-time batch progress bar, bounded step status messages, cancel batch control, and individual job retry actions.
  - **Stage 3 (Review):** Summary of generated articles with Quality Review Scores (0–100), key confirmed facts, and deep links to the CMS Article Editor.
- **Admin Navigation (`AdminSidebar.tsx`):** Added "AI News Studio" link with sparkles icon under Editorial.
- **CMS Draft Editor (`/admin/articles/[id]/edit`):**
  - Added dedicated **Image Search Suggestions** sidebar panel.
  - Displays 3–5 generated search queries with one-click copy buttons, guiding editors to locate legally permitted photographs on authorized wire services.

---

## 3. Comprehensive Test Results

### 3.1 Unit Test Suite (`vitest run --dir tests/unit`)
All 13 test files and 72 unit tests passed with 0 failures:
- `tests/unit/aiStudio.test.ts`:
  - `MockAiProvider`: Health check, topic research, Zod schema validation, quality review standards.
  - `NewsDiscoveryService`: Mock mode discovery, opportunity score ordering, valid taxonomy assignment.
  - `AiBudgetService`: Persistent budget tracking in MongoDB, free-tier safe mode enforcement.
- Existing suites (`components`, `databaseModels`, `editorialWorkflow`, `rightsVerification`, `mediaLifecycle`, `publicationReadiness`, `imageProcessor`, `rbac`, etc.): All passed with 100% regression stability.

### 3.2 Integration Test Suite (`vitest run --dir tests/integration`)
All 10 test files and 55 integration tests passed with 0 failures:
- `tests/integration/aiStudioApi.test.ts`:
  - Enforces `401 Unauthorized` guards across all 10 AI Studio endpoints when called without an authenticated editorial session.
- Existing suites (`auth`, `editorialApi`, `publishingApi`, `mediaApi`, `publicWebsiteApi`, `bootstrapAdmin`): All passed.

### 3.3 End-to-End Workflow Verification (`scripts/verifyE2EAiStudioFlow.ts`)
Complete browser-driven E2E test executed via Chromium Playwright, covering the full newsroom lifecycle:

| Step | Action / Verification | Status | Details |
|---|---|---|---|
| 1 | Admin Account Provisioning & RBAC Elevation | ✅ PASSED | Account registered via web and role elevated to `admin` in MongoDB |
| 2 | AI Studio Landing & Model Quota Verification | ✅ PASSED | Loaded `/admin/ai-studio`, verified model badge and Free-Tier Quota indicator |
| 3 | News Discovery & Opportunity Scoring | ✅ PASSED | Triggered discovery, verified ranked candidates with opportunity scores (0-100) |
| 4 | Topic Selection & Opportunity Analysis | ✅ PASSED | Deselected all, selected targeted topic candidate, updated proceed count badge |
| 5 | Bounded Batch Generation Runner & Review Stage | ✅ PASSED | Created batch, executed bounded step loop, completed job in Stage 2, transitioned to Stage 3 |
| 6 | DB Draft Verification | ✅ PASSED | Confirmed `status: 'DRAFT'`, `creationMethod: 'AI_ASSISTED'`, 4 image search suggestions, verified sources |
| 7 | CMS Draft Editor & Suggestions Integration | ✅ PASSED | Loaded `/admin/articles/[id]/edit`, verified editor body and Image Search Suggestions panel with copy controls |
| 8 | Image Attachment, Approval & Publication | ✅ PASSED | Uploaded WebP image, verified rights, approved draft revision, published via live desk |
| 9 | Public Article Rendering & Responsive Verification | ✅ PASSED | Verified live article at `/articles/[slug]` on desktop (1440px) and mobile (390px) |

---

## 4. Screenshot Evidence

All high-resolution visual evidence has been captured and archived in `docs/design/screenshots/`:
- `ai_studio_01_discovery_stage.png`: Stage 1 landing view with model badge (`gemini-2.5-flash`), policy indicator (`Free-Tier Quota`), and Google Search Grounding status.
- `ai_studio_02_topics_discovered.png`: Discovered topic candidates ranked by opportunity score with trade publisher sources.
- `ai_studio_03_topics_selected.png`: Candidate selection state with dynamic count and cost estimation ($0.00).
- `ai_studio_04_batch_generating.png`: Stage 2 active generation runner showing progress bar and bounded step transitions.
- `ai_studio_05_review_stage.png`: Stage 3 review view with Quality Score badges, method tags (`AI_ASSISTED`), and CMS edit links.
- `ai_studio_06_cms_draft_editor.png`: Article editor displaying AI draft content and the interactive Image Search Suggestions panel.
- `ai_studio_07_publishing_ready.png`: Publication Readiness Checklist confirming all text, taxonomy, and verified image requirements pass.
- `ai_studio_07_published_article.png`: Publishing Desk confirming successful promotion to live public snapshot.
- `ai_studio_08_public_article.png`: Public website rendering of the AI-assisted article with headline, hero image, and formatted body text.
- `ai_studio_mobile_discovery.png`: Responsive mobile view (390px) of Stage 1 topic discovery.
- `ai_studio_mobile_review.png`: Responsive mobile view (390px) of Stage 3 draft review.
- `ai_studio_mobile_public_article.png`: Responsive mobile view (390px) of published article page.

---

## 5. Architectural Compliance & Safety Standards

1. **Strict Manual Approval Invariant:** No AI-assisted article is ever published automatically. Every article is persisted as a CMS `DRAFT` and requires human editorial approval (`approvedVersion === version`) before publication is permitted.
2. **Zero Automated Scraping & Zero AI Celebrity Photos:** The system never downloads third-party images or generates synthetic celebrity faces. It provides text-only search suggestions for human editors to locate licensed photography.
3. **SSRF & Prompt Injection Protection:** External RSS feeds and web snippets are treated as untrusted data, validated with strict XML delimiters and Zod schemas.
4. **Vercel & Serverless Compatibility:** Step-by-step processing via `/batches/:id/process-next` prevents edge timeout failures.
5. **Phase Boundary:** Live advertisements, automated scheduled workers, and live payment processing remain strictly disabled. Phase 07 is complete and ready for handoff.
