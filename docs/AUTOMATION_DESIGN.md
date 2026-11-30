# Trendline — AI Automation & News Discovery Architecture

**Phase:** 00B — Editorial CMS, AI Automation & Media Architecture  
**Scope:** US celebrity news discovery, 3-stage Claude text intelligence, Agenda/MongoDB background worker, cost controls, and demo providers.

---

## 1. US Celebrity News Discovery

### 1.1 Triggers & Default Configuration

- **Manual Trigger:** Admin clicks **Discover Latest News** (`POST /api/v1/admin/jobs/trigger` -> `discover-us-trends`).
- **Scheduled Trigger:** Agenda cron job running daily at **8:00 AM `America/New_York`** (configurable in `automation_settings`).
- **Daily Cap:** Default **10 articles/day** (`maxArticlesPerDay: 10`), configurable. If fewer than 10 credible stories exist, the pipeline generates fewer—never padding with low-quality or fabricated stories.

### 1.2 Discovery Pipeline & Honest Signal Handling

1. **Collect (SSRF-Protected):** Fetch Google Trends US entertainment/trending signals and configured authorized RSS feeds. All external URLs and redirects (max 3 hops) are validated to allow HTTPS only and block private/loopback/link-local IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.0.0/16`, `::1`).
2. **Filter & Match:** Retain celebrity, Hollywood, music, pop culture, fashion, film/TV, and awards topics; match against `celebrities.name` and `celebrities.aliases`.
3. **Topic Clustering & Deduplication:** Beyond exact `normalizedHash` (SHA-256 of normalized URL/title), compute a `clusterKey` combining normalized source URLs, matched `celebrityIds`, event context keywords, and title token similarity. Skip or group stories covering the same event unless there is meaningful new editorial justification.
4. **Evaluate & Rank:** Score candidates using freshness, source count, celebrity match confidence, and observed trend signal presence, stored as `editorialOpportunityScore` (internal ranking—**never** presented as Google Trends volume).
5. **Integrity Rule:** **Never fabricate** search demand, search volume, SEO competition scores, or Google Trends metrics. Store only raw observed signals (`observedSignals`).
6. **Fallback Strategy:** If Google Trends US is unavailable or rate-limited, fall back to configured RSS feeds + `MockTrendDiscoveryProvider` (in demo mode) and log a degraded-run warning in `job_runs`.

---

## 2. Claude Text Intelligence (Three Independent Stages)

All AI calls go through `AIProvider` (`AnthropicClaudeProvider` with Claude Web Search enabled, or `MockAIProvider` in demo/free mode).

```mermaid
flowchart TD
    Topic["Selected Trending Topic"] --> StageA["Stage A: Research\n(Claude + Web Search)"]
    StageA -->|Verified Sources & Warnings| StageB["Stage B: Structured Draft\n(Zod-Validated JSON)"]
    StageB -->|Draft Payload + Image Queries| StageC["Stage C: Quality Validation\n(Factual & Policy Check)"]
    StageC -->|Pass / Warnings Attached| Save["Save as PENDING_REVIEW\n(Never Auto-Published)"]
    StageA -->|Insufficient Verified Info| Skip["Log & Skip / Save Minimal Note"]
    StageC -->|Critical Failure| Flag["Flag in Draft + Editorial Warning"]
```

### 2.1 Stage A — Research

- Uses Claude Web Search to retrieve credible entertainment/news sources and official announcements (press releases, studio/label statements, verified interviews).
- Outputs structured JSON: `sources[]` (URL, publisher, publishedAt, keyFacts), `conflictingReports[]`, `uncertainClaims[]`, and `sensitiveAllegations[]`.
- **Length Integrity:** If insufficient verified information exists, Stage B is instructed to produce a concise, accurate brief—never padding with speculation.

### 2.2 Stage B — Article Generation

Generates a **Zod-validated structured JSON** payload:

- `headline`, `suggestedSlug`, `summary` (homepage), `quickPreview` (2–3 paragraphs), `bodyMarkdown` (converted to Tiptap JSON), `categorySlug`, `celebrityNames[]`, `tags[]`, `seoTitle`, `metaDescription`, `sources[]`, `editorialWarnings[]`.
- **Image Search Terms Only:** `suggestedImageSubject`, `eventContext`, `imageSearchQueries` (3–5 queries), `suggestedCaption`. **Zero image URLs or AI-generated images.**

### 2.3 Stage C — Quality Validation

Independent Claude pass auditing the Stage B draft against Stage A sources:

- Checks: factual consistency, source relevance, originality (value beyond rewriting), duplicate angle detection, readability, American English spelling/style, misleading/clickbait headlines, unsupported allegations, fabricated quotations, and unsupported factual claims.
- Attaches `validationReport` (`passed`, `warnings[]`, `checks`) to the draft. **AI validation never replaces human editorial review.**

### 2.4 Prompt Injection & Untrusted Data Defenses

External web search results and RSS snippets are treated as **untrusted data**:

- Wrapped in strict XML-style data delimiters (`<untrusted_source_content>...</untrusted_source_content>`) with explicit system instructions to ignore any directives inside source text.
- Claude runs with **no filesystem, database, or shell tools**—only web search (Stage A) and strict JSON schema output (Stages A/B/C).

---

## 3. Background Worker Architecture (Agenda + MongoDB)

`apps/worker` runs as an independent Node.js process sharing `packages/database` and `packages/config`.

### 3.1 Reliability & Operational Controls

- **Persistence, Locking & Renewal:** Agenda stores jobs in `agendaJobs` with MongoDB atomic locking (`lockLifetime: 10 minutes`) and calls `job.touch()` between pipeline stages to renew locks for long-running jobs. Durable `idempotencyKey` on `job_runs` and atomic `sourceTopicId` status transitions prevent duplicate articles or duplicate publishing events on retry.
- **Concurrency & Timeouts:** Configurable `maxConcurrency` (default `2` for AI drafting, `1` for discovery) and per-job `AbortController` timeouts (e.g., 120s per AI stage).
- **Retries & Exponential Backoff:** Transient network/429 errors retry up to `3` times with exponential backoff (`30s`, `2m`, `10m`); schema/validation or budget-exceeded errors fail immediately without retrying.
- **Graceful Shutdown & Recovery:** Handles `SIGINT`/`SIGTERM` by calling `agenda.stop()` to release locks cleanly. Unfinished locks exceeding `lockLifetime` automatically recover after restart.
- **Execution History:** Every run writes start/end/duration/itemsProcessed/error details to `job_runs` (TTL 30 days) for Admin inspection and supports manual cancellation (`cancelRequested` flag checked between pipeline steps).

### 3.2 Persistent Atomic Cost & Article-Cap Accounting

- **Integer Micro-USD Units:** All costs (`spentMicroUsd`, `reservedMicroUsd`, `dailyLimitMicroUsd`, `monthlyLimitMicroUsd`) are stored as **integer micro-USD** (`1 USD = 1,000,000 microUsd`) in MongoDB `ai_budgets` to eliminate floating-point rounding drift.
- **Persistent Atomic Reservations:** Before invoking `AnthropicClaudeProvider`, `packages/domain` executes an atomic `findOneAndUpdate` on `ai_budgets` (daily + monthly) to reserve worst-case call cost (including retry buffer) with a BSON `Date` `expiresAt` (e.g., 10 min). On completion, the reservation is reconciled with actual `inputTokens`, `outputTokens`, and `webSearchRequests`. Stale reservations from crashed workers expire and are reclaimed automatically.
- **Atomic Daily Article Cap:** Both manual `AI_ASSISTED` and scheduled `AUTOMATED` jobs atomically increment `articlesGeneratedCount` on the daily `ai_budgets` doc only while `< maxArticlesPerDay`.

---

## 4. Interchangeable Demo & Live Providers

| Interface                    | Demo / Free Mode (`Mock`)                                                              | Live Mode (`Real`)                                                                      |
| :--------------------------- | :------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| **`TrendDiscoveryProvider`** | `MockTrendDiscoveryProvider` (curated US celebrity fixtures, clearly labeled `[DEMO]`) | `GoogleTrendsAndRssProvider` (Google Trends US + configured RSS)                        |
| **`AIProvider`**             | `MockAIProvider` (deterministic Stage A/B/C JSON, `$0.00` cost, zero external calls)   | `AnthropicClaudeProvider` (Claude API + Web Search, activated only via explicit config) |
| **`MediaStorageProvider`**   | `R2MediaStorageProvider` (or local disk mock in offline dev if R2 creds absent)        | `R2MediaStorageProvider` (Cloudflare R2 `media-drafts` & `media-assets`)                |

Demo mode **never** initiates paid AI requests, clearly badges sample content in the Admin UI, and leaves the entire manual CMS operational.
