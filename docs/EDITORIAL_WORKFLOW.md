# Trendline — Editorial Workflow & CMS Architecture

**Phase:** 00B — Editorial CMS, AI Automation & Media Architecture  
**Scope:** Unified article creation, Tiptap CMS, backend-enforced editorial state machine, concurrency control, and content sanitization.

---

## 1. Unified Article Creation Architecture

Trendline supports three distinct article creation methods that converge into a single editorial pipeline:

| Method            | Trigger                               | AI Dependency                    | Initial State                                     |
| :---------------- | :------------------------------------ | :------------------------------- | :------------------------------------------------ |
| **`MANUAL`**      | Editor/Admin clicks **New Article**   | None (works offline/zero AI)     | `DRAFT`                                           |
| **`AI_ASSISTED`** | Editor enters topic, keywords, or URL | Claude API (or `MockAIProvider`) | `RESEARCHING` -> `DRAFT` / `PENDING_REVIEW`       |
| **`AUTOMATED`**   | Scheduled or manual Discovery job     | Claude API (or `MockAIProvider`) | `DISCOVERED` -> `RESEARCHING` -> `PENDING_REVIEW` |

### 1.1 Shared Pipeline Guarantees

- **Single Data Model:** All three methods persist to `articles`, `article_versions`, and `editorial_reviews` with `creationMethod` (`MANUAL | AI_ASSISTED | AUTOMATED`) recorded for auditing and analytics.
- **Zero-AI Resilience:** `MANUAL` creation, editing, media upload, preview, approval, scheduling, and publishing have zero runtime dependency on Anthropic APIs or `apps/worker`.
- **Mandatory Human Gate:** No `AI_ASSISTED` or `AUTOMATED` article may transition to `SCHEDULED` or `PUBLISHED` without explicit human approval tied to the exact article version.

---

## 2. Editorial Lifecycle & State Machine

The backend (`apps/api`) is the sole authority for state transitions. Every transition executes as an atomic `findOneAndUpdate` guarded by expected `status` and `version`, and writes an immutable `audit_logs` entry.

```mermaid
stateDiagram-v2
    [*] --> DISCOVERED : Automated discovery
    [*] --> DRAFT : Manual creation
    [*] --> RESEARCHING : AI-assisted start

    DISCOVERED --> RESEARCHING : Start AI research/draft
    DISCOVERED --> DRAFT : Convert to manual draft
    DISCOVERED --> REJECTED : Dismiss topic

    RESEARCHING --> DRAFT : Research/draft complete (editor edits)
    RESEARCHING --> PENDING_REVIEW : Auto-pipeline complete
    RESEARCHING --> DRAFT : AI failure (manual fallback)

    DRAFT --> PENDING_REVIEW : Submit for review
    DRAFT --> APPROVED : Single-admin fast-approve (MANUAL only)
    DRAFT --> ARCHIVED : Archive

    PENDING_REVIEW --> APPROVED : Human approves exact version
    PENDING_REVIEW --> CHANGES_REQUIRED : Reviewer requests edits
    PENDING_REVIEW --> REJECTED : Reviewer rejects

    CHANGES_REQUIRED --> PENDING_REVIEW : Editor resubmits
    CHANGES_REQUIRED --> DRAFT : Return to drafting
    CHANGES_REQUIRED --> ARCHIVED : Archive

    APPROVED --> SCHEDULED : Set future publishAt
    APPROVED --> PUBLISHED : Publish immediately
    APPROVED --> DRAFT : Content edited (invalidates approval)

    SCHEDULED --> PUBLISHED : Worker/Admin publishes at publishAt
    SCHEDULED --> DRAFT : Content edited or unscheduled (invalidates approval)

    PUBLISHED --> DRAFT : Unpublish
    PUBLISHED --> PUBLISHED : Versioned correction (Admin/Editor)
    PUBLISHED --> ARCHIVED : Archive

    REJECTED --> DRAFT : Reopen
    REJECTED --> ARCHIVED : Archive
    ARCHIVED --> DRAFT : Restore
```

### 2.1 Transition & Authorization Matrix

| Transition                                | Allowed Roles                                   | Guards & Side Effects                                                                                                                                                                                                                                                                                                                    |
| :---------------------------------------- | :---------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `* -> PENDING_REVIEW`                     | `editor`, `admin`                               | Validates required fields (headline, slug, summary, body, category).                                                                                                                                                                                                                                                                     |
| `PENDING_REVIEW -> APPROVED`              | `editor`, `admin`                               | Records `editorial_reviews` decision, `approvedBy`, `approvedAt`, and `approvedVersion = article.version`.                                                                                                                                                                                                                               |
| `DRAFT -> APPROVED`                       | `admin`                                         | Permitted **only** for `creationMethod === "MANUAL"` (single-admin fast path). Records `approvedVersion`.                                                                                                                                                                                                                                |
| `APPROVED / SCHEDULED -> PUBLISHED`       | `editor`, `admin` (or `worker` for `SCHEDULED`) | **Hard Guard:** `article.approvedVersion === article.version`, `approvedBy != null`, and all `heroImageId` + `inlineMediaIds` have `verified` non-revoked rights. Sets `publishedVersion = article.version` inside a MongoDB transaction (`article_versions` + `audit_logs`), promotes media, and invalidates Next.js cache. Idempotent. |
| `APPROVED / SCHEDULED -> DRAFT` (on edit) | `editor`, `admin`                               | Any content mutation on an `APPROVED` or `SCHEDULED` article automatically clears `approvedVersion`, `approvedBy`, `scheduledAt`, and resets status to `DRAFT` without touching `publishedVersion`.                                                                                                                                      |
| `PUBLISHED` Correction Flow               | `editor`, `admin`                               | Editing a live article creates a new draft revision (`version + 1`) that **must** pass `PENDING_REVIEW` -> `APPROVED` before replacing `publishedVersion`. Unpublished draft edits never alter the live public article.                                                                                                                  |

_(Future Multi-Editor Support: `editorial_reviews` is a separate collection; adding multi-editor quorum only requires checking `distinct(reviewerId) >= requiredApprovals` before allowing `APPROVED`.)_

---

## 3. Manual CMS & Tiptap Rich-Text Editor

### 3.1 Editor Capabilities

Built with **Tiptap** (ProseMirror) in `apps/web`, storing canonical ProseMirror JSON (`bodyJson`) and backend-rendered, sanitized HTML (`bodyHtml`):

- **Core Fields:** Headline, URL slug (auto-generated + editable), homepage summary, quick preview excerpt, category, celebrity tags, free/premium access toggle, featured toggle, author, SEO title, meta description, source references.
- **Rich-Text Nodes:** Headings (`H2`–`H4`), bold/italic/underline, bullet/ordered lists, blockquotes, links (`rel="noopener noreferrer"`), and custom **Trendline Image Node** (references `mediaId` with caption & attribution—never raw external `<img>` URLs).
- **Editorial Aids:** Desktop & mobile live preview (Stage 2 modal + Stage 3 full page), read-time calculation, and collapsible **Image Search Suggestions** panel.

### 3.2 Concurrency, Autosave & Sanitization

- **Optimistic Concurrency:** Every `PATCH /admin/articles/:id` requires `version`. If the DB `version` has changed, `apps/api` returns `409 Conflict` with the latest server version so editors never silently overwrite each other.
- **Unsaved-Change Protection:** Client tracks dirty state (`beforeunload` warning + navigation guard) and stores emergency local recovery snapshots in `localStorage` keyed by `articleId` + `version`.
- **Autosave:** Debounced (e.g., 15s idle) background `PATCH` for `DRAFT` / `CHANGES_REQUIRED` articles; does **not** auto-create noisy `article_versions` snapshots (snapshots are created on explicit Save, Submit, Approve, Publish, and Correction).
- **Validation & Sanitization:** `apps/api` validates `bodyJson` against a strict ProseMirror node/mark allowlist, renders HTML server-side, and passes output through `sanitize-html` (stripping `<script>`, `<iframe>`, `on*` handlers, and `javascript:` URIs).

---

## 4. Published Corrections, Rollback, Unpublishing & Archiving

- **Corrections:** Corrections to a `PUBLISHED` article are edited on a new draft revision (`version + 1`) and require authorized review/approval (`editorial_reviews`) before updating `publishedVersion`, preserving the permanent URL and `publishedAt` while updating `lastCorrectedAt`.
- **Safe Rollback:** Restoring a historical `article_versions` snapshot copies that snapshot into a new `DRAFT` revision (`version + 1`), requiring review/approval before replacing `publishedVersion`. Referenced `publishedVersion` and `approvedVersion` snapshots never expire (`expiresAt: null`).
- **Unpublishing:** Transitions `PUBLISHED -> DRAFT`, clears `publishedVersion` from public queries, triggers immediate Next.js cache invalidation, and logs `audit_logs`.
- **Archiving:** Transitions to `ARCHIVED` (soft-removal from public feeds and active admin queues) while preserving revision history for auditability.
