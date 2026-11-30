# Trendline — Media Management & Rights Architecture

**Phase:** 00B — Editorial CMS, AI Automation & Media Architecture  
**Storage:** Cloudflare R2 (`media-drafts` private bucket, `media-assets` public bucket)  
**Metadata:** MongoDB (`media_assets` collection — zero image binaries in MongoDB)

---

## 1. Mandatory MVP Image Policy

- **No Automated Image Discovery or Scraping:** Trendline never searches, scrapes, or downloads images from Instagram, Google Images, TMZ, People, or any external site.
- **No AI-Generated Celebrity Photos:** Claude generates **text search queries only** (celebrity names, event/context, suggested subject, 3–5 search queries, optional caption).
- **Discovery Aids Only:** The Admin UI provides one-click copy buttons and external search launch links (Wikimedia Commons, Openverse, general web search). Opening a search link **does not** grant legal permission to publish.
- **Human Rights Gate:** An administrator/editor must manually verify image relevance, copyright, license, and commercial editorial usage rights before uploading and approving an image.

---

## 2. Media Metadata Model (`media_assets`)

Every uploaded image stores full rights, provenance, and variant metadata in MongoDB:

| Field Group                   | Fields                                                                                                                                                                                                                                                                                                                                     |
| :---------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity & Dedup**          | `mediaId` (`_id`), `checksum` (SHA-256 of original uploaded bytes for duplicate detection)                                                                                                                                                                                                                                                 |
| **Provenance & Rights**       | `originalSourceUrl`, `photographer`, `copyrightOwner?`, `licenseType` (e.g., `CC-BY-4.0`, `CC-BY-SA-4.0`, `Editorial-Press`, `Owned`), `licenseUrl?`, `attribution` (required for approval), `usageRestrictions?`, `modificationPermissions` (`allowCropAndResize` \| `noModification`), `captureDate?`                                    |
| **Editorial Metadata**        | `caption?`, `altText`, `celebrityIds[]`, `tags[]`                                                                                                                                                                                                                                                                                          |
| **Verification & Visibility** | `rightsVerificationStatus` (`unverified` \| `verified` \| `rejected`), `libraryVisibility` (`private_draft` \| `public_library`), `verifiedBy?` (ref `users`), `verifiedAt?`                                                                                                                                                               |
| **Storage & Variants**        | `status` (`draft` \| `approved` \| `revoked` \| `archived`), `assetVersion` (integer), `bucket` (`media-drafts` \| `media-assets`), `originalDimensions` (`{ width, height }`), `originalMimeType`, `optimizedMimeType`, `r2Keys` (`v{assetVersion}/{mediaId}/{variant}.{ext}`), `publicUrls?` (`{ cover, feed, thumbnail }`), `sizeBytes` |

---

## 3. Image Optimization (Sharp)

When `modificationPermissions === "allowCropAndResize"` (default for permissive licenses/press kits):

- **Bounded Concurrency:** Sharp processing runs behind a bounded concurrency queue (max `2` concurrent transforms) to prevent memory spikes.
- **Actual MIME Recording:** Record both `originalMimeType` and `optimizedMimeType` (prefer `image/webp` for optimized variants; when `noModification` applies, preserve `originalMimeType` without forcing WebP).
- **Responsive Variants (Never Upscale):**
  - **Cover:** up to `1600px` wide (if original width `< 1600`, keep original width).
  - **Feed:** `~800px` wide (if original `< 800`, keep original width).
  - **Thumbnail:** `~400px` wide.
- **Editorial Integrity:** Never upscale low-resolution images and never misleadingly alter or composite editorial photographs. If `modificationPermissions === "noModification"`, store the original format/dimensions without cropping.

---

## 4. Two-Bucket Promotion & Failure Handling

MongoDB and Cloudflare R2 cannot share a single atomic transaction. Trendline uses an **idempotent two-phase promotion flow** with compensation and cleanup:

```mermaid
sequenceDiagram
    participant Admin as Admin Browser
    participant API as apps/api
    participant Sharp as Sharp Processor
    participant R2D as R2: media-drafts (Private)
    participant R2P as R2: media-assets (Public)
    participant DB as MongoDB (media_assets)

    Admin->>API: POST /admin/media/upload (file + rights metadata)
    API->>API: Check SHA-256 checksum (warn/reuse if duplicate)
    API->>Sharp: Generate WebP variants (no upscaling)
    API->>R2D: PutObject (draft keys)
    API->>DB: Insert media_assets (status: "draft")
    API-->>Admin: Return mediaId + short-lived signed preview URL

    Note over Admin,R2P: Upon Media Approval or Article Publish
    Admin->>API: POST /admin/media/:id/approve
    API->>DB: Verify rightsVerificationStatus === "verified" & attribution present
    API->>R2P: CopyObject from media-drafts -> media-assets (idempotent)
    API->>DB: Update status="approved", bucket="media-assets", publicUrls
    API->>R2D: DeleteObject draft keys (best-effort; queued cleanup on fail)
```

### 4.1 Private Draft Previews

- `media-drafts` is strictly private.
- Authorized editors/admins receive **short-lived presigned GET URLs** (e.g., 15-minute TTL) generated by `apps/api` for previewing unpublished media.

### 4.2 Partial Failure Compensation, Safe Deletion & Takedown

- **Upload Failure:** If R2 `PutObject` succeeds but MongoDB insert fails, `apps/api` immediately issues a best-effort `DeleteObject` on the draft keys; any orphaned keys are swept by a periodic cleanup job.
- **Promotion & Visibility Separation:** Verifying rights (`rightsVerificationStatus: "verified"`) does **not** automatically expose an image publicly; an editor/admin must explicitly approve/release it to `public_library` (`media-assets`) using immutable `v{assetVersion}` object keys. Before article publication, `packages/domain` validates that `heroImageId` and all `inlineMediaIds` are `verified` and not `revoked`.
- **Safe Deletion:** `DELETE /admin/media/:id` atomically checks `articles` (`DRAFT`, `SCHEDULED`, `PUBLISHED`, `APPROVED`) **and** retained `article_versions` snapshots. If referenced (`> 0`), deletion is **blocked (`409 Conflict`)**.
- **Takedown & CDN Purge:** On `POST /admin/media/:id/revoke`, `apps/api` marks `status: "revoked"`, detaches/flags affected public articles, deletes the `media-assets` R2 objects, purges the Cloudflare CDN cache URL, and logs an `audit_logs` event.
