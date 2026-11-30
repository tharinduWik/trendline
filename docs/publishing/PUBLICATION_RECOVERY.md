# Publication Recovery — Trendline Phase 05

## Overview

The `PublicationOperation` document provides durability and recovery capability for the R2 promotion process. Every publication attempt — whether successful, failed, or partial — is tracked.

---

## PublicationOperation Model

```typescript
interface IPublicationOperation {
  articleId: ObjectId;
  targetVersion: number;
  operationType: 'publish' | 'unpublish' | 'update';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'rolled_back';
  actorId: string;
  actorEmail: string;
  stagedAssets: {
    mediaAssetId: ObjectId;
    sourceKey: string; // media-drafts/optimized/{id}.webp
    destinationKey: string; // images/{id}.webp
    promotionStatus: 'pending' | 'copied' | 'failed';
  }[];
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}
```

---

## Failure Scenarios

### 1. R2 Copy Failure During Publication

**Symptom:** `CopyObjectCommand` throws an error.

**Recovery:**

1. The `PublicationOperation` is recorded with `status: 'failed'` and `error` message
2. The article status is **not** updated — it remains `APPROVED`
3. The publisher can retry from the Publication Desk
4. No partial state exists: either the copy succeeds or the article is not published

### 2. MongoDB Write Failure After R2 Copy

**Symptom:** R2 copy succeeded, but MongoDB update failed.

**Recovery:**

1. This is a rare partial state: the asset exists in `media-assets` but the article is not marked as `PUBLISHED`
2. Recovery: re-run the publication. The `CopyObjectCommand` is idempotent — copying again will overwrite with the same object
3. The `PublicationOperation` document with `in_progress` status identifies stuck operations
4. An admin can manually set the article to `PUBLISHED` and update `publishedVersion` if needed

### 3. Network Timeout During Promotion

**Symptom:** Operation hangs and no completion is recorded.

**Recovery:**

1. Check `PublicationOperation` documents with `status: 'in_progress'` and `createdAt` older than 5 minutes
2. Inspect `stagedAssets[].promotionStatus` to identify partially promoted media
3. Resume from last successful `stagedAssets` entry

---

## Monitoring for Stuck Operations

```js
// Detect stuck operations (> 5 minutes in_progress)
const stuckOps = await PublicationOperation.find({
  status: 'in_progress',
  createdAt: { $lt: new Date(Date.now() - 5 * 60 * 1000) },
});
```

Expose this via the admin monitoring panel (future phase).

---

## Audit Trail

All publication events are recorded in `audit_logs`:

| Event                  | Action                 |
| ---------------------- | ---------------------- |
| Article published      | `publishing.publish`   |
| Article unpublished    | `publishing.unpublish` |
| Scheduled for future   | `publishing.schedule`  |
| Rights-blocked attempt | `publishing.blocked`   |

Each entry includes `actorId`, `actorEmail`, `actorRole`, `targetId`, `outcome`, and `details`.
