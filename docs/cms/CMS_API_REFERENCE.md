# Trendline CMS API Reference

## 1. Authentication & Base Conventions

- **Base URL:** `/api/v1/editorial`
- **Protocol:** HTTPS (in production), HTTP (in local development)
- **Session Authentication:** Better Auth session cookie (`better-auth.session_token`).
- **Response Format:**
  ```json
  {
    "data": { ... },
    "meta": {
      "requestId": "req_a24d4a78ad99daac",
      "timestamp": "2026-11-28T07:24:58.237Z"
    }
  }
  ```
- **Error Response Format:**
  ```json
  {
    "error": {
      "code": "CONCURRENCY_CONFLICT",
      "message": "Another editor has modified this article."
    },
    "meta": {
      "requestId": "req_...",
      "timestamp": "..."
    }
  }
  ```

---

## 2. Article Endpoints

### 2.1 List Articles

- **Endpoint:** `GET /api/v1/editorial/articles`
- **Permission:** `PERMISSIONS.ARTICLE_READ` (`writer`, `editor`, `admin`, `super_admin`)
- **Query Parameters:**
  - `page` (integer, default `1`)
  - `limit` (integer, default `20`, max `100`)
  - `status` (`DRAFT`, `PENDING_REVIEW`, `CHANGES_REQUIRED`, `APPROVED`, `REJECTED`)
  - `categoryId` (ObjectId string)
  - `authorId` (string)
  - `search` (string, searches title, subtitle, summary)

### 2.2 Create Article (Manual)

- **Endpoint:** `POST /api/v1/editorial/articles`
- **Permission:** `PERMISSIONS.ARTICLE_CREATE` (`writer`, `editor`, `admin`, `super_admin`)
- **Body:**
  ```json
  {
    "title": "Movie Star Confirms Return for Sequel",
    "subtitle": "Exclusive details on the high-profile franchise return",
    "summary": "Full overview of production schedule and studio confirmation.",
    "categoryId": "65f1a2b3c4d5e6f7a8b9c0d1",
    "tags": ["hollywood", "movies"],
    "celebrityIds": ["65f1a2b3c4d5e6f7a8b9c0d2"],
    "isPremium": false,
    "isFeatured": false
  }
  ```
- **Response:** HTTP 201 Created with Article object (`status: "DRAFT"`, `version: 1`).

### 2.3 Get Article By ID

- **Endpoint:** `GET /api/v1/editorial/articles/:id`
- **Permission:** `PERMISSIONS.ARTICLE_READ`
- **Response:** Complete article document with populated taxonomies.

### 2.4 Update Draft (With Optimistic Concurrency Control)

- **Endpoint:** `PUT /api/v1/editorial/articles/:id/draft`
- **Permission:** `PERMISSIONS.ARTICLE_EDIT_OWN` (writer) / `PERMISSIONS.ARTICLE_EDIT_ALL` (editor, admin)
- **Body:**
  ```json
  {
    "expectedVersion": 2,
    "title": "Updated Headline",
    "subtitle": "Updated Subdeck",
    "summary": "Updated summary...",
    "bodyJson": { "type": "doc", "content": [...] },
    "categoryId": "65f1...",
    "tags": ["cinema", "sequel"],
    "sources": [
      {
        "title": "Variety Report",
        "url": "https://variety.com/example",
        "publisher": "Variety",
        "notes": "Verified with agent"
      }
    ],
    "seo": {
      "metaTitle": "SEO Title | Trendline",
      "metaDescription": "Optimized description..."
    },
    "changeNote": "Revised second paragraph"
  }
  ```
- **Response:**
  - `200 OK`: Updated article with incremented version (`version: 3`).
  - `409 Conflict`: If `article.version !== expectedVersion`.

### 2.5 Submit for Editorial Review

- **Endpoint:** `POST /api/v1/editorial/articles/:id/submit`
- **Permission:** `PERMISSIONS.ARTICLE_SUBMIT`
- **Constraint:** Allowed only from `DRAFT` or `CHANGES_REQUIRED`. Writers can only submit their own stories.
- **Response:** HTTP 200 OK (`status: "PENDING_REVIEW"`).

### 2.6 Request Changes (Editorial Feedback)

- **Endpoint:** `POST /api/v1/editorial/articles/:id/review/request-changes`
- **Permission:** `PERMISSIONS.ARTICLE_REVIEW` (`editor`, `admin`, `super_admin`)
- **Separation of Duties:** Author cannot review their own article.
- **Body:**
  ```json
  {
    "notes": "Please verify the contract signing date with legal.",
    "checklist": {
      "factualAccuracy": true,
      "sourceCredibility": false
    }
  }
  ```
- **Response:** HTTP 200 OK (`status: "CHANGES_REQUIRED"`).

### 2.7 Approve Exact Revision

- **Endpoint:** `POST /api/v1/editorial/articles/:id/review/approve`
- **Permission:** `PERMISSIONS.ARTICLE_REVIEW` (`editor`, `admin`, `super_admin`)
- **Separation of Duties:** Approver cannot be author (unless `super_admin`).
- **Body:**
  ```json
  {
    "notes": "All legal and factual checks passed.",
    "checklist": {
      "factualAccuracy": true,
      "sourceCredibility": true,
      "headlineAccuracy": true,
      "grammarReadability": true,
      "originality": true,
      "editorialTone": true,
      "sensitiveClaimsConfirmed": true,
      "copyrightClearance": true,
      "defamationPrivacyChecked": true,
      "seoReadiness": true,
      "sourcesVerified": true,
      "rightsClearedMedia": true
    }
  }
  ```
- **Response:** HTTP 200 OK (`status: "APPROVED"`, `approvedVersion: 3`, `expiresAt: null`).

### 2.8 Revision History & Restoration

- **Endpoint:** `GET /api/v1/editorial/articles/:id/revisions`
  - Returns array of historical snapshots from `article_versions`.
- **Endpoint:** `POST /api/v1/editorial/articles/:id/revisions/:versionNumber/restore`
  - Restores the exact content of `versionNumber` into a new draft increment (`version: N + 1`, `status: "DRAFT"`).

---

## 3. Taxonomy Endpoints

- `GET /api/v1/editorial/categories`: List all categories.
- `POST /api/v1/editorial/categories`: Create category (Admin/Editor).
- `PUT /api/v1/editorial/categories/:id`: Update category.
- `DELETE /api/v1/editorial/categories/:id`: Delete category (protected against in-use articles).
- `GET /api/v1/editorial/tags`: List tags with search and sort.
- `POST /api/v1/editorial/tags`: Create/normalize tag.
- `GET /api/v1/editorial/celebrities`: List celebrities with pagination and filter.
- `POST /api/v1/editorial/celebrities`: Create celebrity profile.
- `GET /api/v1/editorial/authors`: List safe author public bylines.
