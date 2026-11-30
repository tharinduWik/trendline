# Trendline — Database Design (MongoDB Atlas)

**Database:** `media_db` (Cluster: `media-cluster`, Project: `media-platform`)  
**ODM:** Mongoose (TypeScript, strict schema validation)  
**Tier Constraints:** MongoDB Atlas Free Tier (M0 — 512 MB storage, shared CPU/RAM, max 500 connections, no Atlas Search triggers/dedicated nodes).

---

## 1. Design Principles & Free-Tier Strategy

1. **No Image Binaries in MongoDB:** All media lives in Cloudflare R2 (`media-drafts` / `media-assets`). MongoDB stores metadata and R2 object keys only.
2. **Avoid Unbounded Arrays:** Revisions (`article_versions`), user bookmarks (`bookmarks`), editorial reviews (`editorial_reviews`), and daily metrics (`article_metrics`) are separate collections—never unbounded arrays on `articles` or `users`.
3. **Pragmatic Embedding:** Small, strictly bounded subdocuments (`seo`, `sources` capped at 20 items, `variants` for 3 image sizes) are embedded to avoid extra collections and `$lookup` joins.
4. **Connection Pooling:** Configure `maxPoolSize: 10` in `apps/api` and `maxPoolSize: 5` in `apps/worker` to stay well within Atlas M0 connection limits.
5. **TTL Retention Policies (BSON Date Only):** High-volume operational logs (`session`, `audit_logs`, `api_usage`, `job_runs`, `trending_topics`) use MongoDB TTL indexes strictly on **BSON `Date`** fields (`expiresAt` or `createdAt`)—never date strings. `article_versions` and `editorial_reviews` referenced by published or approved articles **never** expire (`expiresAt: null`).
6. **Atomic Single-Document Updates:** Counters (`article_metrics`, `articles.viewCount`) use atomic `$inc` operations without multi-document transactions where unnecessary.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has"
    USERS ||--o{ SUBSCRIPTIONS : "owns"
    USERS ||--o{ BOOKMARKS : "saves"
    USERS ||--o{ ARTICLES : "authors"
    CATEGORIES ||--o{ ARTICLES : "categorizes"
    CELEBRITIES ||--o{ ARTICLES : "featured_in"
    MEDIA_ASSETS ||--o{ ARTICLES : "hero_image"
    ARTICLES ||--o{ ARTICLE_VERSIONS : "snapshots"
    ARTICLES ||--o{ EDITORIAL_REVIEWS : "reviewed_by"
    ARTICLES ||--o{ ARTICLE_METRICS : "tracks_daily"
    ARTICLES ||--o{ BOOKMARKS : "bookmarked_in"
    TRENDING_TOPICS ||--o| ARTICLES : "inspires"
    SUBSCRIPTIONS ||--o{ PAYMENT_EVENTS : "logs"
```

---

## 3. Collection Consolidation & Modeling Decisions

| Candidate Entity    | Decision                                 | Rationale                                                                                                                                |
| :------------------ | :--------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| `article_sources`   | **Embed in `articles.sources`** (max 20) | Sources belong exclusively to an article; avoids extra collection & join overhead. URL normalization handles dedup in `trending_topics`. |
| `article_versions`  | **Separate collection**                  | Prevents `articles` documents from bloating past 16 MB; retains last 20 versions or 90 days via TTL.                                     |
| `editorial_reviews` | **Separate collection**                  | Clean audit trail of multi-round editor feedback without mutating published article payload.                                             |
| `article_metrics`   | **Daily-bucketed collection**            | One doc per `(articleId, date)` updated atomically via `$inc` instead of one doc per page view.                                          |
| `background_jobs`   | **`agendaJobs` + `job_runs`**            | Agenda manages `agendaJobs` for scheduling/locking; `job_runs` stores clean, TTL-pruned execution history for the Admin UI.              |

---

## 4. Core Collection Schemas & Indexes

### 4.1 `users` & `sessions` (Managed by Better Auth MongoDB Adapter)

- **`user` (`users`)**: `_id`, `email` (unique, lowercase), `emailVerified`, `name`, `image?`, `role` (`reader` | `editor` | `admin` — strictly independent of subscription entitlements), `status` (`active` | `suspended`), `createdAt`, `updatedAt`.
  - **Indexes:** `{ email: 1 }` (unique), `{ role: 1, status: 1 }`.
- **`session` (`sessions`) & `account` / `verification`**: Managed by `@better-auth/mongo-adapter` with BSON `Date` `expiresAt` TTL index (`expireAfterSeconds: 0`), `token` (unique), `userId`, `ipAddress?`, `userAgent?`.

### 4.2 `articles`

- **Fields:**
  - `_id`, `slug` (unique), `title`, `subtitle?`, `summary` (max 300 chars)
  - `creationMethod`: `MANUAL` | `AI_ASSISTED` | `AUTOMATED`
  - `bodyJson` (Tiptap ProseMirror JSON), `bodyHtml` (sanitized rendered HTML), `bodyText` (plain text for search & read-time)
  - `excerpt` (first ~2 paragraphs for Stage 2 Quick Preview)
  - `status`: `DISCOVERED` | `RESEARCHING` | `DRAFT` | `PENDING_REVIEW` | `CHANGES_REQUIRED` | `APPROVED` | `SCHEDULED` | `PUBLISHED` | `REJECTED` | `ARCHIVED`
  - `isFeatured` (boolean), `isPremium` (boolean), `readTimeMinutes` (number)
  - `categoryId` (ref `categories`), `celebrityIds` (ref `celebrities[]`, max 10), `tags` (`string[]`, max 15)
  - `heroImageId` (ref `media_assets`), `inlineMediaIds` (ref `media_assets[]`), `authorId` (ref `users`)
  - `sources`: `[{ title, url, publisher, publishedAt?, accessedAt }]` (max 20)
  - `imageSearchSuggestions?`: `{ suggestedSubject, eventContext, queries: string[], suggestedCaption? }`
  - `editorialWarnings`: `string[]`, `aiValidationReport?`: `{ passed: boolean, warnings: string[], checkedAt }`
  - `seo`: `{ metaTitle?, metaDescription?, canonicalUrl? }`
  - `sourceTopicId?` (ref `trending_topics`)
  - `approvedBy?` (ref `users`), `approvedAt?`, `approvedVersion?` (integer — must match reviewed revision to publish)
  - `publishedVersion?` (integer — points to the immutable `article_versions` snapshot currently live on the public site; unpublished draft edits do **not** alter `publishedVersion`)
  - `isDemo` (boolean, default `false` — prevents demo content from appearing in production)
  - `scheduledAt?`, `publishedAt?`, `lastCorrectedAt?`, `correctionNote?`
  - `version` (integer, incremented on every edit for **optimistic concurrency**), `createdAt`, `updatedAt`.
    _(Note: Operational `viewCount` is stored in `article_metrics` / a separate `article_stats` projection rather than mutating the editorial `articles` document on every page view.)_
- **Indexes:**
  - `{ slug: 1 }` (unique)
  - `{ status: 1, publishedAt: -1 }` (Stage 1 Latest News feed)
  - `{ status: 1, scheduledAt: 1 }` (Worker scheduled-publication lookup)
  - `{ status: 1, isFeatured: 1, publishedAt: -1 }` (Featured spotlight)
  - `{ status: 1, viewCount: -1 }` (Most-Read stories)
  - `{ status: 1, categoryId: 1, publishedAt: -1 }` (Category feed)
  - `{ status: 1, celebrityIds: 1, publishedAt: -1 }` (Celebrity profile feed)
  - Text Index: `{ title: "text", summary: "text", tags: "text", bodyText: "text" }` with weights `{ title: 10, summary: 5, tags: 4, bodyText: 1 }`.

### 4.3 `article_versions` & `editorial_reviews`

- **`article_versions`**: Immutable complete publication snapshots: `_id`, `articleId` (ref `articles`), `versionNumber`, `title`, `subtitle?`, `slug`, `summary`, `excerpt`, `bodyJson`, `bodyHtml`, `bodyText`, `categoryId`, `celebrityIds`, `tags`, `heroImageId?`, `inlineMediaIds`, `sources`, `seo`, `isPremium`, `isFeatured`, `authorId`, `editedBy` (ref `users`), `changeType` (`save` | `submit` | `approve` | `publish` | `correction` | `restore`), `changeNote?`, `expiresAt` (BSON `Date | null` — **`null` for all published/approved revisions so they never expire**), `createdAt`.
  - **Indexes:** `{ articleId: 1, versionNumber: -1 }` (unique), `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0`, partial/sparse where `expiresAt != null`).
- **`editorial_reviews`**: `_id`, `articleId` (ref `articles`), `reviewedVersion` (integer — exact revision reviewed), `reviewerId` (ref `users`), `decision` (`approved` | `changes_requested` | `rejected`), `notes`, `checklist` (`{ sourcesVerified: boolean, rightsClearedMedia: boolean, toneChecked: boolean, sensitiveClaimsConfirmed: boolean }`), `createdAt`.
  - **Indexes:** `{ articleId: 1, reviewedVersion: -1, createdAt: -1 }`.

### 4.4 `categories` & `celebrities`

- **`categories`**: `_id`, `name`, `slug` (unique), `description?`, `displayOrder`, `isActive`, `createdAt`, `updatedAt`.
  - **Indexes:** `{ slug: 1 }` (unique), `{ isActive: 1, displayOrder: 1 }`.
- **`celebrities`**: `_id`, `name`, `slug` (unique), `aliases` (`string[]`), `bio?`, `primaryNiche`, `headshotMediaId?` (ref `media_assets`), `isActive`, `createdAt`, `updatedAt`.
  - **Indexes:** `{ slug: 1 }` (unique), `{ name: "text", aliases: "text" }`.

### 4.5 `media_assets`

- **Fields:**
  - `_id`, `checksum` (SHA-256 of original bytes for duplicate detection), `assetVersion` (integer, incremented on replacement for immutable R2 keys)
  - `status` (`draft` | `approved` | `revoked` | `archived`), `libraryVisibility` (`private_draft` | `public_library`), `bucket` (`media-drafts` | `media-assets`)
  - `originalSourceUrl`, `photographer`, `copyrightOwner?`, `licenseType`, `licenseUrl?`, `attribution` (required for approval), `usageRestrictions?`, `modificationPermissions` (`allowCropAndResize` | `noModification`), `captureDate?`
  - `caption?`, `altText`, `celebrityIds` (ref `celebrities[]`), `tags` (`string[]`)
  - `rightsVerificationStatus` (`unverified` | `verified` | `rejected`), `verifiedBy?` (ref `users`), `verifiedAt?`
  - `originalDimensions` (`{ width, height }`), `originalMimeType`, `optimizedMimeType`, `r2Keys` (`{ draftOriginalKey, draftVariants: { cover, feed, thumbnail }, publicVariants?: { cover, feed, thumbnail } }`), `publicUrls?` (`{ cover, feed, thumbnail }`)
  - `sizeBytes`, `uploadedBy` (ref `users`), `createdAt`, `updatedAt`.
- **Indexes:** `{ checksum: 1 }`, `{ status: 1, libraryVisibility: 1, rightsVerificationStatus: 1, createdAt: -1 }`, `{ celebrityIds: 1 }`, `{ uploadedBy: 1 }`.

### 4.6 `trending_topics`

- **Fields:** `_id`, `title`, `clusterKey` (normalized event/celebrity cluster key), `normalizedHash` (SHA-256 of normalized title/URL), `sourceType` (`google_trends_us` | `rss` | `mock`), `sourceName`, `sourceUrl`, `snippet?`, `observedSignals` (`{ source: string, observedAt: Date, rssSourceCount: number }`), `editorialOpportunityScore` (internal ranking score—never presented as Google Trends volume), `matchedCelebrityIds` (ref `celebrities[]`), `status` (`new` | `draft_created` | `dismissed`), `isDemo` (boolean), `articleId?` (ref `articles`), `discoveredAt` (BSON `Date`), `expiresAt` (BSON `Date | null`), `createdAt` (BSON `Date`).
- **Indexes:** `{ normalizedHash: 1 }` (unique), `{ clusterKey: 1, discoveredAt: -1 }`, `{ status: 1, editorialOpportunityScore: -1, discoveredAt: -1 }`, `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0`).

### 4.7 `bookmarks` & `article_metrics`

- **`bookmarks`**: `_id`, `userId` (ref `users`), `articleId` (ref `articles`), `createdAt`.
  - **Indexes:** `{ userId: 1, articleId: 1 }` (unique), `{ userId: 1, createdAt: -1 }`.
- **`article_metrics`**: `_id`, `articleId` (ref `articles`), `dateKey` (`YYYY-MM-DD`), `bucketDate` (BSON `Date` UTC midnight), `views`, `previews`, `shares`, `bookmarks`.
  - **Indexes:** `{ articleId: 1, dateKey: -1 }` (unique), `{ bucketDate: 1 }` (TTL 365 days — BSON `Date`).

### 4.8 `subscriptions` & `payment_events` (MVP Simulated)

- **`subscriptions`**: `_id`, `userId` (ref `users`, unique), `plan` (`free` | `plus_monthly` | `plus_annual`), `status` (`active` | `canceled` | `expired`), `isSimulated` (default `true`), `currentPeriodStart`, `currentPeriodEnd`, `createdAt`, `updatedAt`.
- **`payment_events`**: `_id`, `subscriptionId` (ref `subscriptions`), `userId` (ref `users`), `eventType` (`simulated_checkout` | `simulated_renewal` | `simulated_cancel`), `amountCents`, `currency` (`USD`), `metadata`, `createdAt`.
  - **Indexes:** `{ subscriptionId: 1, createdAt: -1 }`, `{ createdAt: 1 }` (TTL 180 days).

### 4.9 `automation_settings`, `system_settings`, `ai_budgets`, `job_runs`, `api_usage`, `audit_logs`

- **`automation_settings`**: Singleton document (`key: "default"`): `discoveryEnabled`, `discoveryCron` (default `"0 8 * * *"`), `discoveryTimezone` (default `"America/New_York"`), `maxArticlesPerDay` (default `10`), `trendProvider` (`mock` | `real`), `rssFeeds` (`[{ name, url, enabled }]`), `aiProvider` (`mock` | `anthropic`), `aiModel`, `dailyLimitMicroUsd` (integer micro-USD), `monthlyLimitMicroUsd` (integer micro-USD), `autoDraftEnabled`, `updatedBy`, `updatedAt`.
- **`ai_budgets`**: Persistent atomic budget & article-cap tracking (`periodType`: `"daily" | "monthly"`, `periodKey`: `"YYYY-MM-DD" | "YYYY-MM"`, `spentMicroUsd` integer, `reservedMicroUsd` integer, `articlesGeneratedCount` integer, `reservations`: `[{ reservationId, jobRunId, amountMicroUsd, expiresAt: Date }]`).
  - **Indexes:** `{ periodType: 1, periodKey: 1 }` (unique).
- **`system_settings`**: Singleton document (`key: "default"`): `brandName`, `tagline`, `domain`, `logoUrl?`, `primaryColor`, `adsEnabled`, `subscriptionsEnabled`, `updatedBy`, `updatedAt`.
- **`job_runs`**: `_id`, `idempotencyKey` (unique sparse), `jobName`, `agendaJobId`, `status` (`running` | `completed` | `failed` | `canceled`), `cancelRequested` (boolean), `startedAt` (BSON `Date`), `finishedAt?`, `durationMs?`, `itemsProcessed`, `errorMessage?`.
  - **Indexes:** `{ idempotencyKey: 1 }` (unique sparse), `{ jobName: 1, startedAt: -1 }`, `{ startedAt: 1 }` (TTL 30 days).
- **`api_usage`**: `_id`, `provider` (`mock` | `anthropic`), `model`, `operation` (`research` | `draft` | `validate`), `inputTokens`, `outputTokens`, `webSearchRequests`, `estimatedCostMicroUsd` (integer), `articleId?`, `jobRunId?`, `triggeredBy` (ref `users` or `"worker"`), `createdAt` (BSON `Date`).
  - **Indexes:** `{ createdAt: 1 }` (TTL 90 days), `{ provider: 1, createdAt: -1 }`.
- **`audit_logs`**: `_id`, `actorId` (ref `users`), `action` (e.g. `article.publish`, `media.revoke`, `settings.update`), `targetType`, `targetId`, `changes?`, `ipAddress?`, `createdAt` (BSON `Date`).
  - **Indexes:** `{ createdAt: 1 }` (TTL 90 days), `{ targetType: 1, targetId: 1, createdAt: -1 }`.

---

## 5. Pagination, Search & Backup Strategy

- **Pagination:**
  - **Public Feeds:** Cursor-based pagination (`?cursor=<publishedAt>_<_id>&limit=12`) for stable infinite/load-more scrolling.
  - **Admin Tables:** Offset pagination (`?page=1&limit=25&sort=-updatedAt`) for random page jumps.
- **Search Strategy:** MongoDB `$text` search on `articles` for MVP (zero external cost, native to M0).
- **Backup & Recovery:** Do **not** assume automatic Atlas M0 backups are available. Use documented `mongodump` / `mongorestore` scripts (paired with R2 manifest sync) stored in encrypted/access-restricted storage, run weekly and before schema changes, with periodic restoration drills.
