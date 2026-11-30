# Image Processing Pipeline — Trendline Phase 05

## Strategy: Single Optimized Image

Trendline uses a **single-image optimization strategy** to minimize cost, complexity, and storage. One WebP image is generated per upload. Layout adaptation is handled via CSS `object-fit`, `aspect-ratio`, and `focalPoint` metadata.

---

## Pipeline Specification

| Parameter           | Value                                           |
| ------------------- | ----------------------------------------------- |
| Output format       | WebP                                            |
| Maximum width       | 1200px                                          |
| Maximum height      | 1200px                                          |
| Compression quality | 75 (Sharp quality scale)                        |
| Upscaling           | Never — small images preserved at original size |
| EXIF orientation    | Auto-rotated and stripped                       |
| Metadata            | All removed (privacy + size)                    |
| Concurrency         | 1 (sequential processing, low RAM)              |
| Max upload size     | 10MB                                            |
| Max decoded pixels  | 25,000,000 (25MP)                               |

---

## Processing Stages

```mermaid
flowchart TD
    A[Raw Buffer] --> B{Format Check}
    B --> |SVG/XML/HTML| REJECT[Reject — XSS risk]
    B --> |Not an image| REJECT2[Reject — corrupt]
    B --> |JPEG/PNG/WebP| C[Check pixel count]
    C --> |> 25MP| REJECT3[Reject — oversized]
    C --> |OK| D[Auto-rotate via EXIF]
    D --> E[Resize to max 1200x1200\nPreserve aspect ratio\nNo upscaling]
    E --> F[Strip EXIF metadata]
    F --> G[Encode to WebP quality=75]
    G --> H[Generate 16px blur placeholder\nWebP data URL]
    H --> I[SHA-256 checksum]
    I --> J[Measure output metrics]
    J --> K[Return ProcessedImageResult]
```

---

## Deduplication

When an image with an identical SHA-256 checksum is uploaded:

1. A **new `MediaAsset` document** is created (preserving separate attribution, uploader, license)
2. The **same R2 object is reused** (no redundant storage or Sharp processing)
3. The `isDuplicate: true` flag is returned to the caller

This balances provenance correctness with storage efficiency.

---

## Blur Placeholder Generation

A 16×16 pixel version is encoded to a base64 WebP data URL and stored as `blurDataUrl` on the `MediaAsset` document. This enables:

- Instant low-quality image placeholder (LQIP) on first paint
- CSS `blur` transition while full WebP loads
- No separate round-trip needed

---

## Focal Point & Crop Metadata

The `focalPoint` (`{ x: 0.0–1.0, y: 0.0–1.0 }`) enables art direction across all layout contexts:

```css
img {
  object-fit: cover;
  object-position: calc(var(--fp-x) * 100%) calc(var(--fp-y) * 100%);
}
```

Optional named crop rectangles (`16:9`, `4:3`, `1:1`) are stored as pixel coordinates and can be used in future responsive image rendering without re-uploading.

---

## Output Metrics

| Metric              | Included in Result                |
| ------------------- | --------------------------------- |
| `width`, `height`   | Optimized pixel dimensions        |
| `aspectRatio`       | `width / height` (rounded to 4dp) |
| `sizeBytes`         | Optimized WebP byte length        |
| `originalSizeBytes` | Original uploaded byte length     |
| `compressionRatio`  | `(1 - optimized/original) * 100`  |
| `checksum`          | SHA-256 hex string                |
| `blurDataUrl`       | Base64 WebP placeholder           |
| `durationMs`        | End-to-end processing time        |

---

## Implementation Location

- `packages/domain/src/media/imageProcessor.ts` — `ImageProcessor` class
- `packages/config/src/server.ts` — Configuration constants
