# Authentication Architecture & Implementation — Trendline (Phase 03)

Trendline utilizes an authoritative authentication architecture powered by **Better Auth** with the official `@better-auth/mongo-adapter`.

---

## 1. Core Authentication Principles

1. **Single Auth Authority**: `apps/api` owns authentication entirely. The frontend (`apps/web`) communicates with Better Auth endpoints via same-origin proxy rewrites (`/api/auth/*` -> `http://localhost:4000/api/auth/*`).
2. **HttpOnly Cookie Sessions**: Sessions are stored securely in browser cookies configured with:
   - `HttpOnly`: Prevents JavaScript access and protects against XSS token exfiltration.
   - `SameSite=Lax`: Defends against Cross-Site Request Forgery (CSRF).
   - `Secure`: Enforced in production HTTPS environments.
3. **Decoupled Subscription Entitlements**: A user's administrative/newsroom `role` is strictly decoupled from their `subscription` entitlement. A simulated subscription can never escalate a user's role to editor or administrator.

---

## 2. Session Revocation & Multi-Device Logout

### User-Initiated Revocation:

- Endpoint: `POST /api/v1/account/sessions/revoke-all`
- Users can sign out from all browsers with a single click. Better Auth revokes all active session tokens associated with `userId`.

### Administrative Suspension & Revocation:

- Endpoint: `PATCH /api/v1/admin/users/:id/status`
- When an administrator sets a user's status to `suspended`, `userService.updateUserStatus` immediately and atomically purges all matching session tokens from the `session` collection. The suspended user is rejected on their next API request.

---

## 3. Email Verification & Password Recovery

1. **Email Service Abstraction**:
   - In non-production or test environments, emails are delivered to an in-memory test queue (`sentEmailsOutbox`).
   - Automated tests inspect `emailService.getLastSentEmail()` to verify token dispatch without external network dependencies.
2. **Password Recovery Flow**:
   - `POST /api/auth/forget-password`: Generates a single-use token with 1-hour expiration and dispatches a secure reset link.
   - `POST /api/auth/reset-password`: Validates token and securely updates credential hashes.
