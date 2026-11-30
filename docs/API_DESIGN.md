# Trendline — REST API Design

**Base URL (via Same-Origin Next.js Proxy):** `/api/v1`  
**Backend Direct URL (Local Dev):** `http://localhost:4000/api/v1`  
**Validation:** Zod schemas on `params`, `query`, and `body`  
**Content-Type:** `application/json` (except `multipart/form-data` for media uploads)

---

## 1. Conventions, Envelopes & Error Handling

### 1.1 Standard Response Envelope

- **Success:**
  ```json
  {
    "data": { ... },
    "meta": { "requestId": "req_...", "nextCursor": "...", "total": 42 }
  }
  ```
- **Error:**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Human-readable error summary",
      "details": [{ "path": "title", "message": "Required" }],
      "requestId": "req_..."
    }
  }
  ```

### 1.2 Standard HTTP Status Codes

- `200 OK` / `201 Created` / `204 No Content`
- `400 Bad Request` — Zod validation failure (`VALIDATION_ERROR`)
- `401 Unauthorized` — Missing or expired session cookie (`UNAUTHORIZED`)
- `403 Forbidden` — Insufficient role (`FORBIDDEN`) or premium gate (`PREMIUM_REQUIRED`)
- `404 Not Found` — Resource not found or unpublished on public route (`NOT_FOUND`)
- `409 Conflict` — Duplicate slug/email or optimistic concurrency `version` mismatch (`CONFLICT`)
- `429 Too Many Requests` — Rate limit exceeded (`RATE_LIMITED`)

---

## 2. Public & Reader Endpoints

Public endpoints **strictly filter** `status: "PUBLISHED"` and **never** return `media-drafts` keys, internal review notes, or unpublished drafts.

### 2.0 Health & Readiness (`/api/v1`)

| Method | Path      | Auth   | Description                                                              |
| :----- | :-------- | :----- | :----------------------------------------------------------------------- |
| `GET`  | `/health` | Public | Liveness probe (`200 OK`, uptime).                                       |
| `GET`  | `/ready`  | Public | Readiness probe (checks MongoDB ping & R2 config; `503` if unavailable). |

### 2.1 Authentication (`/api/auth/*` via Better Auth + `/api/v1/auth/me`)

| Method | Path          | Auth        | Description                                                                                                        |
| :----- | :------------ | :---------- | :----------------------------------------------------------------------------------------------------------------- |
| `*`    | `/api/auth/*` | Public/Auth | Better Auth Express handler (`sign-up`, `sign-in`, `sign-out`, session rotation/revocation, CSRF & rate limiting). |
| `GET`  | `/auth/me`    | Auth        | Return current user profile, independent `role`, and active `Trendline Free` / `Trendline Plus` entitlement.       |

### 2.2 Public Articles & Discovery (`/api/v1/public`)

All public responses use **strict Zod allowlist DTOs**—never exposing internal draft fields, `media-drafts` keys, or review notes. Authenticated or `Trendline Plus` responses emit `Cache-Control: private, no-store` and `Vary: Cookie`.

| Method | Path                             | Auth                   | Description                                                                                                                                                                 |
| :----- | :------------------------------- | :--------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/public/feed`                   | Public                 | Stage 1 feed: featured, latest (cursor-paginated), and most-read from `publishedVersion` snapshots. Filters out `isDemo: true` in production.                               |
| `GET`  | `/public/articles/:slug/preview` | Public                 | Stage 2 Quick Preview payload (hero image, headline, `excerpt`, metadata). Never returns full premium body.                                                                 |
| `GET`  | `/public/articles/:slug`         | Public / Optional Auth | Stage 3 Full Article (`publishedVersion` snapshot). Redacts `bodyHtml`, `bodyJson`, and full text if `isPremium: true` and caller lacks `Trendline Plus` (`isGated: true`). |
| `POST` | `/public/articles/:slug/metrics` | Public                 | Increment `views`, `previews`, or `shares` atomically in `article_metrics` (rate-limited).                                                                                  |
| `GET`  | `/public/search`                 | Public                 | Full-text search (`?q=...&category=...&cursor=...`). Never returns `isPremium` body snippets beyond public `summary`.                                                       |
| `GET`  | `/public/trending`               | Public                 | Active trending topic pills for horizontal discovery.                                                                                                                       |
| `GET`  | `/public/categories`             | Public                 | Active categories ordered by `displayOrder`.                                                                                                                                |
| `GET`  | `/public/celebrities`            | Public                 | Active celebrity directory & `?slug=` profile lookup.                                                                                                                       |
| `GET`  | `/public/site-config`            | Public                 | Non-sensitive branding (`brandName`, `tagline`, `logoUrl`, `primaryColor`, `adsEnabled`).                                                                                   |

### 2.3 Reader Bookmarks & Simulated Subscriptions (`/api/v1/me`)

| Method   | Path                        | Auth | Description                                                                                                                                   |
| :------- | :-------------------------- | :--- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/me/bookmarks`             | Auth | List user's saved bookmarks (cursor-paginated).                                                                                               |
| `PUT`    | `/me/bookmarks/:articleId`  | Auth | Save bookmark (idempotent).                                                                                                                   |
| `DELETE` | `/me/bookmarks/:articleId`  | Auth | Remove bookmark.                                                                                                                              |
| `POST`   | `/me/subscription/simulate` | Auth | MVP simulated checkout (`plan: "plus_monthly" \| "plus_annual"` for Trendline Plus). Upgrades user role/subscription & logs `payment_events`. |
| `POST`   | `/me/subscription/cancel`   | Auth | Cancel simulated subscription.                                                                                                                |

---

## 3. Admin & Editorial Endpoints (`/api/v1/admin`)

All `/admin/*` routes require a valid session with `role` in `["editor", "admin"]`. Routes marked **`Admin`** strictly require `role === "admin"`.

### 3.1 Article Management & Editorial Review

| Method  | Path                                            | Role    | Description                                                                                                                                                  |
| :------ | :---------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/admin/articles`                               | Editor+ | Offset-paginated list (`status`, `creationMethod`, `categoryId`, `authorId`, `q`, `page`, `limit`).                                                          |
| `POST`  | `/admin/articles`                               | Editor+ | Create manual draft (`MANUAL`, works with zero AI dependencies).                                                                                             |
| `POST`  | `/admin/articles/ai-assist`                     | Editor+ | Start `AI_ASSISTED` research + draft from topic/keywords/URL.                                                                                                |
| `GET`   | `/admin/articles/:id`                           | Editor+ | Full article + `version` + draft media details.                                                                                                              |
| `PATCH` | `/admin/articles/:id`                           | Editor+ | Update draft/article. Requires `version` in body (`409` on mismatch). Invalidates `APPROVED`/`SCHEDULED` status if edited.                                   |
| `GET`   | `/admin/articles/:id/versions`                  | Editor+ | List revision history snapshots.                                                                                                                             |
| `POST`  | `/admin/articles/:id/versions/:version/restore` | Editor+ | Restore a historical snapshot into a new `DRAFT` revision (`version + 1`) requiring review before publish.                                                   |
| `POST`  | `/admin/articles/:id/submit-review`             | Editor+ | Transition `DRAFT` / `CHANGES_REQUIRED` -> `PENDING_REVIEW`.                                                                                                 |
| `POST`  | `/admin/articles/:id/review`                    | Editor+ | Submit `editorial_reviews` (`approved` / `changes_requested` / `rejected`); locks `approvedVersion`.                                                         |
| `POST`  | `/admin/articles/:id/schedule`                  | Editor+ | Transition `APPROVED` -> `SCHEDULED` with `scheduledAt` (`America/New_York`).                                                                                |
| `POST`  | `/admin/articles/:id/publish`                   | Editor+ | Idempotent publish (`approvedVersion === version` required); validates all cover/inline media, sets `publishedVersion`, triggers Next.js cache invalidation. |
| `POST`  | `/admin/articles/:id/unpublish`                 | Editor+ | Transition `PUBLISHED` -> `DRAFT`, clears `publishedVersion` from public feed, and invalidates cache.                                                        |
| `POST`  | `/admin/articles/:id/correction`                | Editor+ | Submit correction draft (`PENDING_REVIEW` -> `APPROVED` required before replacing `publishedVersion`).                                                       |
| `POST`  | `/admin/articles/:id/archive`                   | Editor+ | Archive article (removes from public feeds and invalidates cache).                                                                                           |

### 3.2 Media Library & Uploads

| Method   | Path                           | Role    | Description                                                                                                                                                                                        |
| :------- | :----------------------------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/admin/media`                 | Editor+ | List media assets (`status`, `libraryVisibility`, `rightsVerificationStatus`, `celebrityId`, `q`, `page`, `limit`).                                                                                |
| `POST`   | `/admin/media/upload`          | Editor+ | `multipart/form-data` upload (max 10 MB, magic-byte + 100 MP check). Checks SHA-256 duplicate, generates bounded-concurrency Sharp variants, stores in `media-drafts` with `v{assetVersion}` keys. |
| `GET`    | `/admin/media/:id/preview-url` | Editor+ | Generate short-lived (15m) signed URL for private `media-drafts` preview.                                                                                                                          |
| `GET`    | `/admin/media/:id/usage`       | Editor+ | List articles & retained `article_versions` referencing this media asset.                                                                                                                          |
| `PATCH`  | `/admin/media/:id`             | Editor+ | Update rights metadata, `altText`, `caption`, `attribution`, `rightsVerificationStatus`.                                                                                                           |
| `POST`   | `/admin/media/:id/approve`     | Editor+ | Requires `verified` rights + attribution + explicit release; idempotent copy from `media-drafts` -> `media-assets` (`public_library`).                                                             |
| `POST`   | `/admin/media/:id/revoke`      | Admin   | Takedown: marks `revoked`, removes from public articles, deletes R2 public keys, and purges CDN cache.                                                                                             |
| `DELETE` | `/admin/media/:id`             | Admin   | Safe delete: blocks with `409` if referenced by `DRAFT`, `SCHEDULED`, `PUBLISHED` articles or retained `article_versions`.                                                                         |

### 3.3 Taxonomies (Categories & Celebrities)

| Method         | Path                     | Role            | Description                         |
| :------------- | :----------------------- | :-------------- | :---------------------------------- |
| `GET/POST`     | `/admin/categories`      | Editor+ / Admin | List or create category.            |
| `PATCH/DELETE` | `/admin/categories/:id`  | Admin           | Update or deactivate category.      |
| `GET/POST`     | `/admin/celebrities`     | Editor+         | List or create celebrity profile.   |
| `PATCH`        | `/admin/celebrities/:id` | Editor+         | Update celebrity profile & aliases. |

### 3.4 News Discovery, AI Drafting & Background Jobs

| Method | Path                                  | Role    | Description                                                                                                     |
| :----- | :------------------------------------ | :------ | :-------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/admin/discovery/topics`             | Editor+ | List ingested `trending_topics` (`status`, `sourceType`, `page`).                                               |
| `POST` | `/admin/discovery/topics/:id/dismiss` | Editor+ | Dismiss a trending topic.                                                                                       |
| `POST` | `/admin/discovery/topics/:id/draft`   | Editor+ | Create a draft from topic (`mode: "manual" \| "ai"`). If `ai`, enqueues/runs `AIProvider` and logs `api_usage`. |
| `POST` | `/admin/jobs/trigger`                 | Admin   | Enqueue immediate Agenda job (`discover-us-trends` or `aggregate-daily-metrics`).                               |
| `GET`  | `/admin/jobs/runs`                    | Editor+ | View `job_runs` execution history.                                                                              |
| `POST` | `/admin/jobs/runs/:runId/cancel`      | Admin   | Request cancellation of an active/queued job run.                                                               |

### 3.5 Operations, Settings, Users & Analytics

| Method      | Path                         | Role    | Description                                                                        |
| :---------- | :--------------------------- | :------ | :--------------------------------------------------------------------------------- |
| `GET/PATCH` | `/admin/settings/automation` | Admin   | Read/update `automation_settings` (cron, RSS feeds, AI provider/model, token cap). |
| `GET/PATCH` | `/admin/settings/system`     | Admin   | Read/update `system_settings` (branding, tagline, colors, feature flags).          |
| `GET`       | `/admin/ai-usage`            | Admin   | Aggregated token & cost stats from `api_usage`.                                    |
| `GET`       | `/admin/analytics/overview`  | Editor+ | Top articles, total views/shares/bookmarks, category breakdown.                    |
| `GET/PATCH` | `/admin/users`               | Admin   | List users, update role or account status.                                         |
| `GET`       | `/admin/audit-logs`          | Admin   | Paginated `audit_logs` viewer.                                                     |
