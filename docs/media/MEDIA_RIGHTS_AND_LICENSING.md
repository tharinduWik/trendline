# Media Rights & Licensing — Trendline Phase 05

## Purpose

Every photograph published on Trendline must have an explicit editorial rights clearance decision by an authorized Editor or Admin. This document defines the rights model, state machine, permissions, and audit trail.

---

## Rights Verification State Machine

| State        | Description                              | Who Sets        |
| ------------ | ---------------------------------------- | --------------- |
| `unverified` | Default on upload — pending review       | System          |
| `verified`   | Rights confirmed for digital publication | Editor / Admin  |
| `rejected`   | Rights explicitly denied                 | Editor / Admin  |
| `expired`    | License expiration date has passed       | System / Editor |
| `revoked`    | Rights retrospectively withdrawn         | Editor / Admin  |
| `restricted` | Conditional or restricted use            | Editor / Admin  |

### Transition Rules

```mermaid
stateDiagram-v2
    [*] --> unverified : Upload
    unverified --> verified : Editor approves
    unverified --> rejected : Editor rejects
    verified --> revoked : Retrospective withdrawal
    verified --> expired : Expiration date reached
    verified --> restricted : Usage scope changed
    rejected --> verified : Re-review and approval
    restricted --> verified : Restriction lifted
```

---

## Permission Requirements

| Action              | Required Permission | Minimum Role |
| ------------------- | ------------------- | ------------ |
| Upload media        | `MEDIA_MANAGE`      | Writer       |
| Update metadata     | `MEDIA_MANAGE`      | Writer       |
| Review rights       | `MEDIA_VERIFY`      | Editor       |
| Delete unreferenced | `MEDIA_MANAGE`      | Writer       |
| Emergency takedown  | `MEDIA_MANAGE`      | Super Admin  |

---

## License Types

| License                   | Identifier                     | Allowed Modifications                  |
| ------------------------- | ------------------------------ | -------------------------------------- |
| Editorial Use Only        | `editorial-use-only`           | Crop and resize (`allowCropAndResize`) |
| Commercially Licensed     | `commercially-licensed`        | Crop and resize                        |
| Directly Authorized Press | `directly-authorized`          | Crop and resize                        |
| CC Attribution            | `creative-commons-attribution` | Crop and resize                        |
| CC0 Public Domain         | `cc0-public-domain`            | All modifications                      |
| CC NoDerivatives          | `creative-commons-nd`          | None (`noModification`)                |
| Unknown                   | `unknown`                      | None until verified                    |

---

## Modification Restriction Enforcement

If `modificationPermissions === 'noModification'`, the `updateCropAndFocalPoint` service method throws a `Licensing restriction` error regardless of the caller's role. This prevents accidental rights violations on NoDerivatives-licensed works.

---

## Audit Trail

Every rights decision is recorded in `audit_logs` with:

- `actorId`, `actorEmail`, `actorRole`
- `action: 'media.rights_reviewed'`
- `targetId: assetId`
- `outcome: 'success'`
- Reviewer identity and timestamp on the asset itself (`verifiedBy`, `verifiedAt`)

---

## Publication Gate

The `PublishingService.validatePublicationEligibility()` enforces:

> If `heroImageId` is set and the asset's `rightsVerificationStatus` is not `verified` or `restricted`, the article is **blocked from publication**.

This is a hard blocking check — not a warning.

---

> [!IMPORTANT]
> Never generate, download, or scrape celebrity photographs using AI or automated tools. Claude outputs text search queries only. All images must be sourced and uploaded manually with explicit rights clearance.
