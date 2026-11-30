# Session Management & Security Reference — Trendline (Phase 03B)

This document provides a comprehensive security and architectural reference for session handling, cookie management, session revocation, and authorization enforcement in Trendline.

---

## 1. Session Storage & Architecture

Trendline implements **server-side stateful sessions** backed by MongoDB and managed through **Better Auth** (`@better-auth/mongo-adapter`).

### 1.1 The `session` Collection

- **`_id`**: Unique ObjectId.
- **`userId`**: ObjectId linking the session to a record in `user`.
- **`token`**: Cryptographically secure, unguessable session token.
- **`expiresAt`**: Expiration timestamp (default: 30 days).
- **`ipAddress`**: Captured client IP address for anomaly detection.
- **`userAgent`**: Captured client browser/OS user agent.
- **`createdAt` / `updatedAt`**: Timestamps.

---

## 2. Cookie Security Attributes

Better Auth sets the session cookie on successful authentication. In Trendline, cookies are configured with:

1. **`HttpOnly`**:
   - The session cookie cannot be read via `document.cookie`. This prevents session theft via Cross-Site Scripting (XSS).
2. **`SameSite=Lax`**:
   - Defends against Cross-Site Request Forgery (CSRF) by preventing the browser from sending session cookies on untrusted cross-origin requests.
3. **`Secure`**:
   - In production environments (`APP_ENV=production`), cookies are only transmitted over TLS/HTTPS connections. In local development (`http://localhost:3000`), the cookie functions over plain HTTP.
4. **`Path=/`**:
   - Accessible across all routes served under the application domain.

---

## 3. Session Revocation Mechanics

Trendline supports two distinct session revocation workflows:

### 3.1 User-Initiated All-Device Sign Out

When a user suspects unauthorized access or uses a public workstation, they can trigger an immediate purge of all active sessions from `/account`:

- **Endpoint:** `POST /api/v1/account/sessions/revoke-all`
- **Action:** Better Auth revokes all tokens matching `userId`.
- **Outcome:** All open browsers/devices are invalidated immediately.

### 3.2 Administrative Account Suspension

When an administrator suspends a user:

- **Endpoint:** `PATCH /api/v1/admin/users/:id/status` with `{ "status": "suspended" }`
- **Action:** `userService.updateUserStatus` directly purges all matching records from the `session` collection:
  ```typescript
  await mongoose.connection.db?.collection('session').deleteMany({
    userId: options.targetUserId,
  });
  ```
- **Outcome:** The suspended user's active session is terminated. Any in-flight or subsequent request to `/api/*` immediately encounters a `401 Unauthorized` or `403 Forbidden` response.

---

## 4. Cache Isolation & Privacy Headers

To prevent public reverse proxies or CDNs from caching authenticated user data, the `account` and `admin` routes enforce strict cache-control directives:

```http
Cache-Control: private, no-cache, no-store, must-revalidate
Vary: Cookie
```

- **`private, no-store`**: Directs shared caches (Cloudflare, Varnish, nginx) never to store response payloads.
- **`Vary: Cookie`**: Ensures caches differentiate responses based on the caller's unique session cookie.
