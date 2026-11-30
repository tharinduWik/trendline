# Cloudflare R2 Operations — Trendline Phase 05

## Overview

Trendline uses two Cloudflare R2 buckets as a staged publication pipeline. The separation enforces that unpublished and draft media never appear on the public CDN.

---

## Bucket Architecture

| Bucket         | Variable            | Access     | Purpose                            |
| -------------- | ------------------- | ---------- | ---------------------------------- |
| `media-drafts` | `R2_PRIVATE_BUCKET` | Private    | Originals + draft optimized images |
| `media-assets` | `R2_PUBLIC_BUCKET`  | Public CDN | Published optimized WebP images    |

---

## Key Naming Conventions

```
media-drafts/
  originals/{assetId}/{sha256}.{ext}      ← Original upload
  optimized/{assetId}.webp               ← Draft-stage WebP

media-assets/
  images/{assetId}.webp                  ← Publication-promoted WebP
```

---

## R2 Operations Used

| Operation | SDK Method                          | Usage                                   |
| --------- | ----------------------------------- | --------------------------------------- |
| Upload    | `PutObjectCommand`                  | Store original + optimized on upload    |
| Copy      | `CopyObjectCommand`                 | Promote draft→public on article publish |
| Delete    | `DeleteObjectCommand`               | Remove on safe delete or rollback       |
| Presign   | `getSignedUrl` + `GetObjectCommand` | 5-minute preview URLs for CMS           |

---

## Staged Promotion (Publication)

When an article is published:

1. `CopyObjectCommand`: `media-drafts/optimized/{id}.webp` → `media-assets/images/{id}.webp`
2. `publicUrl` is set to `{R2_PUBLIC_URL}/images/{id}.webp`
3. `r2Keys.publicOptimizedKey` is recorded
4. `bucket` is updated to `media-assets`
5. A `PublicationOperation` document records the staged asset for durability

This is atomic at the application level. If the copy fails, the operation is recorded as `failed` and can be retried.

---

## Presigned Preview URLs

Draft media (in `media-drafts`) is not publicly accessible. Editorial CMS users receive 5-minute presigned preview URLs via:

```
GET /api/v1/media/{id}/preview-url
```

This endpoint requires authentication and `MEDIA_MANAGE` permission.

---

## Rollback on Unpublish

When an article is unpublished:

1. The article status is set back to `DRAFT`
2. The `publishedVersion` and `publishedAt` are cleared
3. Media assets remain in `media-assets` (retained for future republication)
4. `publicUrl` is preserved — the asset URL remains valid but is no longer served by the public article API

> [!NOTE]
> Media assets are **not** deleted from `media-assets` on unpublish. They are retained to support fast re-publication and to maintain referential integrity with historical `ArticleVersion` snapshots.

---

## Configuration

| Env Variable           | Description                                    |
| ---------------------- | ---------------------------------------------- |
| `R2_ACCOUNT_ID`        | Cloudflare account ID                          |
| `R2_ACCESS_KEY_ID`     | R2 API access key                              |
| `R2_SECRET_ACCESS_KEY` | R2 API secret key                              |
| `R2_ENDPOINT`          | `https://{accountId}.r2.cloudflarestorage.com` |
| `R2_PUBLIC_BUCKET`     | Public bucket name (`media-assets`)            |
| `R2_PRIVATE_BUCKET`    | Private bucket name (`media-drafts`)           |
| `R2_PUBLIC_URL`        | CDN URL base for public images                 |
