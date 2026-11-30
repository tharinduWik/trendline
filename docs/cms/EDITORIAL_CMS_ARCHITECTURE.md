# Trendline Editorial Content Management System (CMS) Architecture

## 1. Executive Summary & Philosophy

Trendline's Editorial CMS is an enterprise-grade digital newsroom application designed specifically for high-velocity US celebrity and entertainment news reporting. It embodies the core architectural tenet of Trendline: **Manual CMS Independence**.

Every newsroom function—story drafting, rich-text composition, source citation, taxonomy tagging, revision tracking, editorial review, and pre-publication approval—operates with **zero runtime dependency** on AI models, automated background scrapers, or third-party syndication APIs. While future phases introduce AI-assisted research and trending topic detection, the editorial platform is completely sovereign and fully functional in an offline or AI-disabled environment.

```
+-----------------------------------------------------------------------------------+
|                            Trendline Newsroom UI                                  |
|  [Tiptap Rich Editor]  [Sources & Citations]  [SEO SERP Preview]  [Review Panel]  |
+-----------------------------------------------------------------------------------+
                                         │
                   HTTP/1.1 (Same-Origin Proxy: /api/*)
                   Cookie: better-auth.session_token (HttpOnly, SameSite=Lax)
                                         ▼
+-----------------------------------------------------------------------------------+
|                             Express 4.21 API Layer                                |
|  - Auth Session Middleware (Better Auth Mongo Adapter)                            |
|  - RBAC Middleware (requirePermission / requireRole)                              |
|  - Zod Request Validation & Sanitization                                          |
|  - Centralized Error Handling (400, 401, 403, 404, 409, 500)                      |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                         Domain Services (@trendline/domain)                       |
|  - ArticleService (Drafts, Concurrency Control, Workflow Engine, History)        |
|  - TaxonomyService (Categories, Tags, Celebrities, Safe Author Byline)            |
|  - TiptapSanitizer (Node validation, XSS prevention, Read Time, Word Count)       |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                        MongoDB Atlas (@trendline/database)                        |
|  - articles (Master Document: status, version, metadata, bodyJson, bodyHtml)      |
|  - article_versions (Immutable Revisions: versionNumber, changeType, expiresAt)   |
|  - editorial_reviews (12-Point Checklist Decisions, Reviewer Feedback)           |
|  - categories, tags, celebrities, authors (Taxonomies & Normalization)            |
|  - audit_logs (Strict Non-Repudiation Newsroom Action Stream)                     |
+-----------------------------------------------------------------------------------+
```

---

## 2. Core Architectural Pillars

### 2.1 Separation of Concerns & Clean Layering

1. **Frontend (`apps/web`):** Next.js 15 App Router providing responsive, dark-mode-first editorial interfaces. Interacts exclusively with `/api/v1/editorial/*` endpoints via same-origin rewrites. It contains zero direct database connections, zero direct R2 calls, and zero domain business rules.
2. **API Layer (`apps/api`):** Express TypeScript application mounted under `/api/v1/editorial`. Enforces authentication, role-based permission checks, Zod input validation, structured Pino request logging, and maps domain exceptions to HTTP status codes.
3. **Domain Layer (`packages/domain`):** Authoritative, stateless business services (`ArticleService`, `TaxonomyService`, `TiptapSanitizer`). Enforces optimistic concurrency locks, workflow state machine transitions, separation-of-duties invariant checks, and rich-text sanitization.
4. **Database Layer (`packages/database`):** Mongoose models and schemas with strict compound indexes, validation constraints, and referential integrity guarantees.

### 2.2 Optimistic Concurrency Control (OCC)

In a high-paced entertainment newsroom, multiple writers and editors may open the same breaking news story concurrently. Trendline prevents silent data overwrites using integer revision counters (`version`):

- Every draft save request (`PUT /api/v1/editorial/articles/:id/draft`) requires an `expectedVersion` integer.
- The service compares `expectedVersion` against the database document's current `version`.
- If `article.version !== expectedVersion`, the server immediately rejects the update with an `OptimisticConcurrencyError`, mapped to **HTTP 409 Conflict**.
- The API response contains the latest server version. The web interface displays a high-visibility warning banner allowing the journalist to either reload the latest version or explicitly overwrite after manual inspection.

### 2.3 Strict Editorial Separation of Duties

To protect journalistic integrity, prevent conflicts of interest, and guarantee compliance with editorial standards:

- **Authors cannot review their own submissions:** An author cannot transition their own article to `CHANGES_REQUIRED`.
- **Authors cannot approve their own submissions:** An author cannot transition their own article to `APPROVED`.
- **Enforcement:** Enforced at the domain layer (`article.authorId === actor.id`), preventing bypass even if an author possesses elevated role claims. Only system `super_admin` accounts hold emergency self-approval override privileges.

### 2.4 Immutable Revision History & Lifecycle Management

Every save, autosave, submission, change request, approval, and restoration writes an immutable snapshot into `article_versions`:

- **Draft Snapshots:** Assigned a 90-day time-to-live (`expiresAt = Date.now() + 90 days`). MongoDB TTL indexes automatically clean up ephemeral scratch drafts.
- **Approved & Published Snapshots:** When an editor approves an article, the matching revision record is permanently preserved with `expiresAt: null`. **Published and approved revisions never expire**.
- **Restoration:** Restoring an older revision increments the article version to `v_{N+1}` and resets the status to `DRAFT`, ensuring that restored text must pass editorial review before publishing.

---

## 3. Data Flow Architecture

### 3.1 Article Creation & Drafting Flow

```
[Writer] ──► Fill Title, Category, Summary ──► POST /api/v1/editorial/articles
                                                        │
                                                        ▼
                                              Validate with Zod
                                                        │
                                                        ▼
                                              ArticleService.createManualArticle()
                                              - Set status: DRAFT
                                              - Set version: 1
                                              - Generate unique URL slug
                                              - Insert Article document
                                              - Insert ArticleVersion (v1)
                                              - Log audit_log event
```

### 3.2 Autosave & Concurrency Flow

```
[Writer Workspace] ──► Debounced 3000ms ──► PUT /api/v1/editorial/articles/:id/draft
                                                    │
                                                    ▼
                                          Check version === expectedVersion
                                             ├─── NO:  409 Conflict Banner
                                             └─── YES:
                                                  - Sanitize Tiptap JSON -> HTML
                                                  - Compute Word Count & Read Time
                                                  - Increment article.version
                                                  - Save Article & create ArticleVersion
                                                  - Return updated article
```

### 3.3 Editorial Review Flow

```
[Writer] ──► Click "Submit for Review" ──► POST /api/v1/editorial/articles/:id/submit
                                                     │
                                                     ▼
                                            Set status: PENDING_REVIEW
                                            Upsert ArticleVersion snapshot
                                                     │
                                                     ▼
[Editor] ──► Open /admin/articles/:id/review ──► Review 12-Point Checklist & Content
                   ├─── Needs Revision ──► POST .../request-changes
                   │                       - Validate actor.id !== article.authorId
                   │                       - Set status: CHANGES_REQUIRED
                   │                       - Record EditorialReview with notes
                   │
                   └─── Editorial Approval ──► POST .../review/approve
                                           - Validate actor.id !== article.authorId
                                           - Set status: APPROVED
                                           - Set approvedVersion = article.version
                                           - Lock revision (expiresAt = null)
                                           - Record EditorialReview
```

---

## 4. Security & Sanitization Architecture

1. **Rich-Text Sanitization:**
   - Raw HTML input is rejected. The editor exchanges structured Tiptap JSON.
   - `TiptapSanitizer` recursively inspects all node types (`paragraph`, `heading`, `bulletList`, `orderedList`, `listItem`, `blockquote`, `codeBlock`, `horizontalRule`) and mark types (`bold`, `italic`, `strike`, `underline`, `code`, `link`).
   - Disallowed nodes and marks are stripped.
   - Text content is strictly HTML-escaped (`&`, `<`, `>`, `"`, `'`).
   - Hyperlink attributes are validated against strict regex: only `http://` and `https://` URLs are accepted. `javascript:`, `data:`, or relative internal protocol vectors are permanently scrubbed.
   - External links automatically receive `rel="noopener noreferrer"`.

2. **Private Preview Protection:**
   - Previews of unreleased drafts are accessible only to authenticated newsroom users (`admin`, `editor`, `writer`).
   - The preview route emits HTTP response headers:
     ```http
     X-Robots-Tag: noindex, nofollow, noarchive, nosnippet
     Cache-Control: private, no-cache, no-store, must-revalidate
     Pragma: no-cache
     Vary: Cookie
     ```
   - Unauthenticated public visitors or search crawlers attempting to access preview routes receive a 401 Unauthorized or 404 Not Found response.

3. **Database Injection & Input Validation:**
   - All query parameters (`status`, `search`, `page`, `limit`) and JSON request bodies are parsed through strict Zod schemas with regex constraints.
   - ObjectIds are validated via `z.string().regex(/^[0-9a-fA-F]{24}$/)` prior to Mongoose query construction, preventing NoSQL query operator injection (`$gt`, `$where`).
