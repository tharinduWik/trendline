# Media Retention & Deletion — Trendline Phase 05

## Retention Policy

Trendline enforces conservative media retention to protect editorial integrity and prevent orphaned references in historical article snapshots.

---

## Reference-Aware Safe Deletion

A media asset **cannot be deleted** if it is referenced by any of the following:

| Reference Type                 | Collection          | Field               |
| ------------------------------ | ------------------- | ------------------- |
| Active article hero image      | `articles`          | `heroImageId`       |
| Active article inline media    | `articles`          | `inlineMediaIds`    |
| Article version snapshot (any) | `article_versions`  | `heroImageId`       |
| Editorial review record        | `editorial_reviews` | (article reference) |

### Deletion Attempt Flow

```mermaid
flowchart TD
    A[safeDelete called] --> B{Has MEDIA_MANAGE permission?}
    B --> |No| DENY[403 Unauthorized]
    B --> |Yes| C{Referenced by active article?}
    C --> |Yes| DENY2[400 — Cannot delete media: currently referenced by article]
    C --> |No| D{Referenced in article versions?}
    D --> |Yes| DENY3[400 — permanently referenced by article revision]
    D --> |No| E[Delete from R2 — draft keys]
    E --> F[Delete MediaAsset document]
    F --> G[Audit log recorded]
```

---

## Emergency Takedown (SUPER_ADMIN)

Emergency takedown bypasses the reference-aware check and immediately:

1. Deletes draft R2 objects (`draftOriginalKey`, `draftOptimizedKey`)
2. Deletes public R2 object (`publicOptimizedKey`) if present
3. Sets `status: 'revoked'` and `rightsVerificationStatus: 'revoked'` on the MongoDB document
4. Clears `publicUrl` from the document
5. Records a `media.emergency_takedown` audit log entry

> [!CAUTION]
> Emergency takedown may cause broken images in published articles if the asset was promoted to `media-assets`. It should only be used for DCMA compliance, rights violations, or legal requirements.

---

## Draft Media Retention

Uploaded images in `media-drafts` are retained indefinitely for:

- Articles in `DRAFT`, `IN_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `SCHEDULED` status
- Historical `article_versions` snapshots (all `expiresAt: null` records)

There is no automatic TTL or garbage collection on draft media. Deletion must be performed manually via the Media Library.

---

## Published Media Retention

Images promoted to `media-assets` are **never automatically deleted**. They remain available even after article unpublication to:

- Maintain immutable published version snapshots
- Support fast re-publication
- Preserve public URL stability for external links and social shares that may have cached the URL

---

## Safe Deletion Eligibility Check

Call `mediaService.checkDeletionEligibility(id)` to preview whether a deletion would be blocked and which references exist, before attempting the delete.
