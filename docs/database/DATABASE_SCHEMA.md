# Database Schema Reference — Trendline (Phase 03)

This document specifies the authoritative MongoDB data model definitions implemented in `@trendline/database` according to the Phase 00 architecture and Phase 03 implementation standards.

---

## 1. Collections & Data Models

### 1.1 `user` & `account` (Better Auth & Newsroom)

- **Collection Name:** `user`
- **Purpose:** Stores authenticated user identity, role, and administrative account state.
- **Key Fields:**
  - `id`: Unique string ID
  - `name`: User full name
  - `email`: Normalized unique lowercase email address
  - `emailVerified`: Boolean verification status
  - `image`: Profile image URL (optional)
  - `role`: Canonical role enum (`reader` | `writer` | `editor` | `admin` | `super_admin`)
  - `status`: Account status enum (`active` | `suspended` | `pending`)
  - `bio`: Author bio for published articles
  - `createdAt`, `updatedAt`: Timestamps

- **Associated Collections:**
  - `account`: Better Auth credential/provider mappings (e.g. `password` hash via Argon2id/scrypt).
  - `session`: Active server-side sessions with `userId`, `token`, `expiresAt`, `ipAddress`, and `userAgent`.
  - `verification`: Time-limited email verification and password reset tokens.

---

### 1.2 `articles` (Editorial CMS Core)

- **Collection Name:** `articles`
- **Purpose:** Primary article document containing metadata, lifecycle state, current version counter, and publishing revision references.
- **Key Fields:**
  - `title`, `subtitle`, `slug`: Article headlines and unique URL slug.
  - `summary`, `excerpt`: Editorial summaries.
  - `bodyJson`, `bodyHtml`, `bodyText`: Rich text representations.
  - `creationMethod`: `MANUAL` | `AI_ASSISTED` | `AUTOMATED`
  - `status`: `DISCOVERED` | `RESEARCHING` | `DRAFT` | `PENDING_REVIEW` | `CHANGES_REQUIRED` | `APPROVED` | `SCHEDULED` | `PUBLISHED` | `REJECTED` | `ARCHIVED`
  - `version`: Monotonically increasing draft revision counter (Optimistic Concurrency Control).
  - `publishedVersion`: Immutable version number currently live (or `null`).
  - `approvedVersion`: Immutable version number approved by an Editor (or `null`).
  - `categoryId`: ObjectId reference to `categories`.
  - `celebrityIds`: Array of ObjectId references to `celebrities`.
  - `tags`: Array of string keywords.
  - `heroImageId`: ObjectId reference to `media_assets`.
  - `isPremium`: Boolean flag gating ad-free / subscriber-only access.
  - `publishedAt`, `scheduledPublishAt`: Scheduling timestamps.

---

### 1.3 `article_versions` (Immutable Historical Revisions)

- **Collection Name:** `article_versions`
- **Purpose:** Complete historical snapshot created on every save, submit, approval, and publish.
- **Retention & Immutability:**
  - Published and approved versions have `expiresAt: null` and **never expire**.
  - Unapproved draft revisions carry a sparse 90-day TTL index (`expiresAt: Date`).

---

### 1.4 `editorial_reviews` (Multi-Round Review Audit)

- **Collection Name:** `editorial_reviews`
- **Purpose:** Complete record of human editorial reviews, approval decisions, and change requests.
- **Key Fields:**
  - `articleId`, `version`: Reviewed target revision.
  - `reviewerId`: User ID of Editor.
  - `decision`: `APPROVED` | `CHANGES_REQUESTED` | `REJECTED`
  - `feedback`: Detailed editorial comments.

---

### 1.5 `media_assets` (Media Metadata & Rights Verification)

- **Collection Name:** `media_assets`
- **Purpose:** Authoritative metadata for uploaded cover and inline imagery.
- **Key Fields:**
  - `checksum`: SHA-256 hash for deduplication.
  - `bucket`: `media-drafts` (private) | `media-assets` (public CDN).
  - `status`: `draft` | `approved` | `revoked` | `archived`
  - `rightsVerificationStatus`: `unverified` | `verified` | `rejected`
  - `modificationPermissions`: `allowCropAndResize` | `noModification`
  - `attribution`, `photographer`, `copyrightOwner`: License metadata.
  - `originalDimensions`: `width` and `height`.
  - `r2Keys`: Key references for draft and public variant paths (`cover`, `feed`, `thumbnail`).

---

### 1.6 `subscriptions` & `subscription_plans`

- **Collection Name:** `subscription_plans`
  - Standard plan tiers: `free`, `plus_monthly`, `plus_annual`.
- **Collection Name:** `subscriptions`
  - Active reader subscriptions decoupled from role-based privileges (`plan`, `status`, `isSimulated`, `currentPeriodEnd`).

---

### 1.7 `ai_budgets` & `api_usage`

- **Collection Name:** `ai_budgets`
  - Atomic micro-USD persistent budget tracking with 2-phase reservation hold (`reservedMicroUsd`, `spentMicroUsd`).
- **Collection Name:** `api_usage`
  - Detailed model token and cost records with 90-day TTL.

---

### 1.8 `audit_logs` (Security & Administration Audit Trail)

- **Collection Name:** `audit_logs`
  - 90-day TTL security event stream recording `action`, `performedBy`, `targetResource`, `ipAddress`, and sensitive-data redacted `metadata`.
