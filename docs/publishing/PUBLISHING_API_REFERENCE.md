# Publishing API Reference — Trendline Phase 05

## Base URL

All endpoints are relative to `/api/v1/editorial/publishing`.

---

## Authentication

All endpoints require a valid Better Auth session cookie. Unauthenticated requests return `401 UNAUTHORIZED`.

---

## Endpoints

### GET `/articles/:id/readiness`

Validate publication eligibility for an article.

**Permissions:** `ARTICLE_PUBLISH`

**Response:**

```json
{
  "data": {
    "eligible": true,
    "articleId": "...",
    "version": 2,
    "passedChecks": [
      "Article status is 'APPROVED'",
      "Working version matches approved version",
      "Title is non-empty (≥10 characters)",
      "Summary is non-empty (≥20 characters)",
      "Body content is non-empty",
      "Category is assigned"
    ],
    "blockingIssues": [],
    "warnings": ["SEO meta title is not set"],
    "article": { ... }
  }
}
```

---

### POST `/articles/:id/publish`

Publish an approved article live. Promotes media assets from `media-drafts` to `media-assets`.

**Permissions:** `ARTICLE_PUBLISH`

**Request:**

```json
{ "notes": "Optional publication notes" }
```

**Response:**

```json
{
  "data": {
    "article": { "status": "PUBLISHED", "publishedVersion": 1, ... },
    "operation": { "status": "completed", "stagedAssets": [...] },
    "snapshot": { "changeType": "publish", "expiresAt": null, ... }
  }
}
```

**Errors:**

- `400 PUBLICATION_BLOCKED` — One or more blocking issues prevent publication
- `404 NOT_FOUND` — Article not found
- `409 CONFLICT` — Article not in APPROVED status

---

### POST `/articles/:id/unpublish`

Retract a live article. Sets status to DRAFT and clears published metadata.

**Permissions:** `ARTICLE_PUBLISH`

**Request:**

```json
{ "reason": "Retracting for editorial correction" }
```

**Response:**

```json
{
  "data": {
    "article": { "status": "DRAFT", "publishedVersion": null, "publishedAt": null }
  }
}
```

---

### GET `/articles/:id/history`

Retrieve the publication operation history for an article.

**Permissions:** `ARTICLE_PUBLISH`

**Response:**

```json
{
  "data": [
    {
      "_id": "...",
      "operationType": "publish",
      "status": "completed",
      "targetVersion": 1,
      "actorId": "...",
      "stagedAssets": [...],
      "createdAt": "2026-11-28T...",
      "completedAt": "2026-11-28T..."
    }
  ]
}
```

---

## Public Article Endpoints

### GET `/api/v1/articles`

Returns paginated published articles for the public website.

**Authentication:** None required

**Query Parameters:**

- `page` (number, default 1)
- `limit` (number, default 12, max 50)
- `category` (string slug)
- `tag` (string)

**Response:**

```json
{
  "data": [ ... ],
  "pagination": { "page": 1, "limit": 12, "total": 142, "totalPages": 12 }
}
```

**Cache-Control:** `public, max-age=60, s-maxage=300`

---

### GET `/api/v1/articles/:slug`

Returns a single published article by slug. Premium content is gated server-side.

**Authentication:** None required (session checked for premium gate)

**Response (Free Article):**

```json
{
  "data": {
    "title": "...",
    "slug": "...",
    "summary": "...",
    "bodyHtml": "...",
    "heroImage": { "publicUrl": "...", "altText": "...", ... },
    "category": { "name": "...", "slug": "..." },
    "publishedAt": "2026-11-28T..."
  }
}
```

**Response (Premium Article — Free User):**

```json
{
  "data": {
    "title": "...",
    "summary": "...",
    "isPremium": true,
    "paywalled": true,
    "bodyHtml": null
  }
}
```

**Errors:**

- `404 ARTICLE_NOT_FOUND` — Article not published or does not exist
