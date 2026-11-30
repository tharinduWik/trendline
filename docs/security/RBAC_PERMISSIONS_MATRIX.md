# RBAC Permissions Matrix — Trendline (Phase 03)

Trendline enforces a strict Role-Based Access Control (RBAC) model implemented across `@trendline/shared` and enforced via `requireRole`, `requirePermission`, and `requireOwnership` middleware in `@trendline/api`.

---

## 1. Canonical Roles

1. **`reader`**: Default registered reader account. Can browse free news, bookmark articles, and manage subscriber preferences.
2. **`writer`**: Staff or freelance newsroom writer. Can draft articles and upload draft media.
3. **`editor`**: Senior editorial newsroom staff. Can review drafts, approve revisions, publish articles, and verify media licensing.
4. **`admin`**: Managing editor or system administrator. Can manage staff users, review security audit logs, configure categories, and manage automation settings.
5. **`super_admin`**: Root administrative authority. Unrestricted privileges, root role assignments, and system-level configuration.

---

## 2. Granular Permissions Matrix

| Permission            | Reader | Writer | Editor | Admin | Super Admin |
| :-------------------- | :----: | :----: | :----: | :---: | :---------: |
| `article:create`      |   ❌   |   ✅   |   ✅   |  ✅   |     ✅      |
| `article:edit_own`    |   ❌   |   ✅   |   ✅   |  ✅   |     ✅      |
| `article:edit_all`    |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `article:submit`      |   ❌   |   ✅   |   ✅   |  ✅   |     ✅      |
| `article:review`      |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `article:approve`     |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `article:publish`     |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `article:unpublish`   |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `media:manage`        |   ❌   |   ✅   |   ✅   |  ✅   |     ✅      |
| `media:verify`        |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `media:revoke`        |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `taxonomy:manage`     |   ❌   |   ❌   |   ✅   |  ✅   |     ✅      |
| `user:read`           |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `user:manage`         |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `role:assign`         |   ❌   |   ❌   |   ❌   |  ✅*  |     ✅      |
| `automation:manage`   |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `subscription:manage` |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `audit:read`          |   ❌   |   ❌   |   ❌   |  ✅   |     ✅      |
| `system:manage`       |   ❌   |   ❌   |   ❌   |  ❌   |     ✅      |

_\*Note on `role:assign`: Admins can only assign `reader`, `writer`, and `editor`. Only `super_admin` can assign or promote users to `admin` or `super_admin`._

---

## 3. Super Admin Invariant Protection

To prevent accidental system lockout, `userService.updateUserRole` and `userService.updateUserStatus` perform an atomic count check:

- If a target user is the last active `super_admin`, demotion or suspension is rejected with a `409 Conflict` error: `"Cannot modify or suspend the last active super administrator."`
