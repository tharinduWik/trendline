# Media Management Architecture — Trendline Phase 05

## Overview

Trendline's media management system is a professional editorial asset pipeline built for a US entertainment news platform. It enforces rights clearance, immutable versioning, and a staged two-bucket Cloudflare R2 storage strategy.

---

## Core Design Principles

| Principle                         | Implementation                                                  |
| --------------------------------- | --------------------------------------------------------------- |
| **Rights-first**                  | No asset may appear publicly without editorial rights clearance |
| **Privacy-by-default**            | All uploads land in `media-drafts` (private)                    |
| **Single-image simplicity**       | One WebP per asset — no multi-variant complexity                |
| **Reference-aware protection**    | Active references block deletion                                |
| **Immutable publication records** | Published article versions never expire                         |

---

## Component Architecture

```mermaid
flowchart TD
    U[Editor Uploads Image] --> MP[Multer Middleware\n10MB limit]
    MP --> IP[ImageProcessor\nSharp Pipeline]
    IP --> R2D[media-drafts R2\noriginals/ + optimized/]
    IP --> DB[(MediaAsset\nMongoDB)]
    DB --> RV[Rights Review\nEditor/Admin]
    RV --> |verified| PUB[PublishingService\nPromotion]
    PUB --> R2A[media-assets R2\nimages/assetId.webp]
    PUB --> |publicUrl set| DB
```

---

## Domain Services

### `MediaService` (`packages/domain/src/media/mediaService.ts`)

- **`uploadAndProcess(input, file, actor)`** — Validates, processes, deduplicates, stores, and records audit
- **`updateMetadata(id, input, actor)`** — Updates attribution, caption, alt text, tags
- **`reviewRights(id, decision, notes, actor)`** — Rights state machine; enforces `MEDIA_VERIFY` permission
- **`updateCropAndFocalPoint(id, focalPoint, crops, actor)`** — Enforces `allowCropAndResize` license constraint
- **`safeDelete(id, actor)`** — Reference-aware deletion with active article / version / review checks
- **`emergencyTakedown(id, actor)`** — SUPER_ADMIN override with cascade status updates
- **`listMedia(query)`** — Paginated, filterable library listing
- **`getPresignedPreviewUrl(id, actor)`** — Time-limited R2 presigned URL for private draft media

### `ImageProcessor` (`packages/domain/src/media/imageProcessor.ts`)

- **`inspect(buffer)`** — Format detection, vector/SVG rejection, pixel limit enforcement
- **`processSingleImage(buffer)`** — Sharp optimization pipeline (see IMAGE_PROCESSING_PIPELINE.md)

---

## R2 Storage Layout

```
media-drafts (private bucket)
├── originals/
│   └── {assetId}/{sha256checksum}.{ext}   ← Original uploaded file
└── optimized/
    └── {assetId}.webp                      ← Draft-phase optimized WebP

media-assets (public bucket — CDN)
└── images/
    └── {assetId}.webp                      ← Publicly available on publication
```

**Public URL pattern:** `https://{R2_PUBLIC_URL}/images/{assetId}.webp`

---

## Media Asset States

```mermaid
stateDiagram-v2
    [*] --> draft : Upload processed
    draft --> approved : Rights verified
    draft --> revoked : Rights revoked
    approved --> revoked : Emergency takedown
    approved --> archived : Article unpublished (asset retained)
    revoked --> [*]
    archived --> [*]
```

---

## Rights Verification Status Machine

| Status       | Meaning                        | Can Publish?    |
| ------------ | ------------------------------ | --------------- |
| `unverified` | Newly uploaded, pending review | ✗ Blocking      |
| `verified`   | Cleared by Editor/Admin        | ✓               |
| `rejected`   | Explicitly denied rights       | ✗ Blocking      |
| `expired`    | License expiration date passed | ✗ Blocking      |
| `revoked`    | Retrospectively withdrawn      | ✗ Blocking      |
| `restricted` | Conditional use only           | ✓ with warnings |

---

## Security Controls

- **Multer file size limit:** 10MB
- **Decoded pixel limit:** 25,000,000 pixels (25MP)
- **Accepted formats:** `image/jpeg`, `image/png`, `image/webp` only
- **SVG/XML/HTML rejection:** Sharp format detection + explicit block
- **File signature validation:** Sharp parses actual binary — MIME spoofing rejected
- **R2 key isolation:** Draft originals are never accessible via public CDN
- **SSRF prevention:** No external URL fetch or automated download — text queries only
