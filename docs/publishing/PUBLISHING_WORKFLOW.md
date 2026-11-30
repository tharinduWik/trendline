# Publishing Workflow — Trendline Phase 05

## Overview

The Trendline publishing engine enforces a mandatory multi-stage workflow from draft creation to live publication. No article may be published without passing all mandatory editorial and media quality gates.

---

## Workflow Stages

```mermaid
flowchart TD
    A[Writer Creates Draft] --> B[Writer Saves & Submits for Review]
    B --> C[Editor/Admin Reviews Revision]
    C --> |Approves| D[APPROVED status set\napprovedVersion = version]
    C --> |Requests Changes| E[CHANGES_REQUESTED\nWriter revises]
    E --> B
    D --> F[Publisher Opens Publication Desk]
    F --> G[PublishingService.validatePublicationEligibility]
    G --> |Blocking issues| H[Publication Blocked\nIssues displayed]
    G --> |All checks pass| I[Publisher Clicks Publish]
    I --> J[R2 Staged Promotion\nmedia-drafts → media-assets]
    J --> K[Immutable ArticleVersion snapshot\nchangeType: publish, expiresAt: null]
    K --> L[Article status: PUBLISHED\npublishedAt, publishedVersion set]
    L --> M[Public API serves article]
```

---

## Publication Eligibility Checks

The `validatePublicationEligibility` service runs synchronously before every publication attempt:

| Check                           | Type     | Description                           |
| ------------------------------- | -------- | ------------------------------------- |
| Article exists                  | Blocking | Article must exist                    |
| Status is APPROVED              | Blocking | Only approved articles may publish    |
| Version matches approvedVersion | Blocking | Prevents publishing a modified draft  |
| Title is non-empty              | Blocking | Minimum 10 characters                 |
| Summary is non-empty            | Blocking | Minimum 20 characters                 |
| Body content is non-empty       | Blocking | Must have substantive HTML content    |
| Category is assigned            | Blocking | Required for taxonomy and SEO         |
| Featured image rights status    | Blocking | Must be `verified` or `restricted`    |
| At least one source cited       | Warning  | Recommended for editorial credibility |
| SEO meta title present          | Warning  | Recommended for search performance    |
| SEO meta description present    | Warning  | Recommended for search performance    |

Warnings are displayed but do not block publication. Blocking issues prevent the publish button from activating.

---

## Human Approval Invariant

> [!IMPORTANT]
> No `AI_ASSISTED`, `AUTOMATED`, or corrected article revision may be published without a human editorial approval matching `approvedVersion === version`.
> This invariant is enforced in `validatePublicationEligibility` and cannot be bypassed via API.

---

## Separation of Duties

Authors cannot approve their own articles. The review system enforces:

- `reviewerId !== authorId` (unless role is `super_admin`)
- Review role must be `editor`, `admin`, or `super_admin`

---

## Unpublication

Unpublishing an article:

1. Sets `status: 'DRAFT'`
2. Clears `publishedAt` and `publishedVersion`
3. Logs a `publishing.unpublish` audit event
4. The public API immediately returns 404 for the article slug
5. Media assets are retained in `media-assets` (not deleted)

---

## Draft Isolation

After publication, if the author edits the working draft:

- The article's `version` increments and status returns to `DRAFT`
- The `publishedVersion` is **not updated**
- The public API continues to serve the **published snapshot** (the `ArticleVersion` with `changeType: 'publish'`)
- The public snapshot is permanently isolated from the working draft

This guarantees that in-progress editorial work never accidentally leaks to the public.
