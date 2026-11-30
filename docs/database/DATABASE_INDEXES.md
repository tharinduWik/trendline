# Database Indexes Reference — Trendline (Phase 03)

This document details the MongoDB indexing strategy implemented across all collections in Trendline to guarantee high-performance query execution, uniqueness enforcement, and automated TTL data expiration.

All indexes are idempotently managed via `syncDatabaseIndexes()` in `@trendline/database`.

---

## 1. Unique Constraints & Lookups

| Collection               | Fields                            | Type / Constraint | Purpose                                          |
| :----------------------- | :-------------------------------- | :---------------- | :----------------------------------------------- |
| `user`                   | `{ email: 1 }`                    | Unique, Sparse    | Fast user lookup and prevents duplicate accounts |
| `categories`             | `{ slug: 1 }`                     | Unique            | Public route routing `/category/:slug`           |
| `tags`                   | `{ slug: 1 }`                     | Unique            | Tag archive routing `/tag/:slug`                 |
| `celebrities`            | `{ slug: 1 }`                     | Unique            | Celebrity profile routing `/celebrity/:slug`     |
| `articles`               | `{ slug: 1 }`                     | Unique            | SEO canonical article slug                       |
| `subscription_plans`     | `{ planId: 1 }`                   | Unique            | Subscription tier lookup                         |
| `trending_topics`        | `{ normalizedTopicHash: 1 }`      | Unique, Sparse    | Prevents duplicate trending topic ingestion      |
| `ai_budgets`             | `{ periodType: 1, periodKey: 1 }` | Unique            | Atomic budget record locking                     |
| `bookmarks`              | `{ userId: 1, articleId: 1 }`     | Unique            | Prevents duplicate reader bookmarks              |
| `newsletter_subscribers` | `{ email: 1 }`                    | Unique            | Prevents duplicate newsletter subscriptions      |

---

## 2. Query Optimization & Compound Indexes

### `articles`

- `{ status: 1, publishedAt: -1 }`: Public homepage, category feeds, and breaking news tickers.
- `{ categoryId: 1, status: 1, publishedAt: -1 }`: Category archive pagination.
- `{ authorId: 1, status: 1, updatedAt: -1 }`: Author dashboard & CMS workspace.
- `{ status: 1, scheduledPublishAt: 1 }`: Background worker scheduler polling.

### `article_versions`

- `{ articleId: 1, versionNumber: -1 }`: Fast retrieval of latest version snapshot.

### `editorial_reviews`

- `{ articleId: 1, round: -1 }`: Editorial review queue and decision history.

### `media_assets`

- `{ checksum: 1 }`: Fast deduplication lookup on file upload.
- `{ rightsVerificationStatus: 1, status: 1 }`: Media library approval workflow.

### `job_runs`

- `{ jobName: 1, startedAt: -1 }`: Background job telemetry and execution history.

---

## 3. Automated TTL (Time-To-Live) Expiration Indexes

MongoDB TTL indexes automatically delete expired ephemeral records via background database threads:

1. **`article_versions`**:
   - Index: `{ expiresAt: 1 }` with `expireAfterSeconds: 0`
   - Unapproved draft revisions expire after 90 days. Approved and published revisions have `expiresAt: null` and **never expire**.
2. **`audit_logs`**:
   - Index: `{ timestamp: 1 }` with `expireAfterSeconds: 7776000` (90 days).
3. **`trending_topics`**:
   - Index: `{ expiresAt: 1 }` with `expireAfterSeconds: 0` (48-hour shelf-life).
4. **`job_runs`**:
   - Index: `{ startedAt: 1 }` with `expireAfterSeconds: 2592000` (30 days).
5. **`api_usage`**:
   - Index: `{ timestamp: 1 }` with `expireAfterSeconds: 7776000` (90 days).
6. **`payment_events`**:
   - Index: `{ timestamp: 1 }` with `expireAfterSeconds: 15552000` (180 days).
