# Trendline — Security & Reliability Architecture

**Phase:** 00C — Security, Reliability, Quality Assurance & Implementation Roadmap  
**Scope:** Threat mitigation, authorization, upload hardening, secret isolation, observability, resilience, and recovery.

---

## 1. Security Architecture

### 1.1 Authentication, Sessions & Authorization

- **Authoritative Backend:** `apps/api` is the single authority for authentication (**Better Auth** with `@better-auth/mongo-adapter` mounted at `/api/auth/*`) and RBAC (`reader`, `editor`, `admin`).
- **Session Management:** Better Auth manages `HttpOnly; SameSite=Lax; Path=/` cookies (`Secure` in HTTPS/production) with built-in session expiration, revocation, session rotation, CSRF origin checks, and account-based login rate limiting.
- **Role vs. Entitlement Separation:** Authorization `role` (`reader`, `editor`, `admin`) is strictly independent of `subscriptions` (`Trendline Free` / `Trendline Plus`). Simulated subscriptions never modify or overwrite `role`.
- **Administrator-Only Operations:** User role management, automation settings, system branding settings, manual job triggers, AI usage/budget controls, media revocation, and permanent media deletion require `role === "admin"`.
- **Premium Content Authorization & Cache Isolation:** Enforced server-side on `GET /api/v1/public/articles/:slug` and `GET /api/v1/public/search`. Unauthorized callers never receive `bodyHtml` or `bodyJson` of `isPremium: true` articles—only `excerpt` and `isGated: true`. Authenticated or `Trendline Plus` responses emit `Cache-Control: private, no-store` and `Vary: Cookie`.

### 1.2 Transport, CSRF, CORS & Rate Limiting

- **Same-Origin Proxy & Restricted CORS:** `apps/web` proxies `/api/*` to `apps/api`. Direct browser CORS on `apps/api` is restricted strictly to the configured `APP_ORIGIN` (no wildcard `*` with credentials).
- **CSRF Protection:** `SameSite=Lax` cookies block cross-site `POST/PATCH/DELETE` form/XHR attacks, reinforced by validating `Origin` / `Referer` against `APP_ORIGIN` on state-changing requests.
- **Rate Limiting:** Tiered `express-rate-limit` (in-memory for single-node MVP):
  - Auth endpoints (`/auth/login`, `/auth/register`): 10 req / 15 min per IP.
  - Public metrics/search: 60 req / min per IP.
  - Admin mutations & uploads: 120 req / min per user.

### 1.3 Input Validation, Injection & XSS Prevention

- **Request Validation:** Every route validates `params`, `query`, and `body` via **Zod** middleware (`rejectUnknown` / strict schemas) before reaching controllers.
- **NoSQL Injection Prevention:** Mongoose `sanitizeFilter` enabled globally + Zod string/ObjectId validation prevents `$gt`/`$ne`/`$where` operator injection.
- **XSS & Safe Rich-Text Rendering:**
  - `bodyJson` is validated against an explicit Tiptap ProseMirror node/mark allowlist (no raw HTML nodes, no `iframe`, no `script`).
  - Server-rendered `bodyHtml` is sanitized with `sanitize-html` (stripping event handlers, `javascript:` URLs, and untrusted tags).
  - React JSX renders text safely; article HTML is rendered inside a sanitized container with strict Content-Security-Policy (`CSP`) headers (`script-src 'self'`, `object-src 'none'`).

### 1.4 Secure Image Uploads & Media Hardening

- **Upload Limits:** `multer` memory storage capped at **10 MB** per file; max 1 file per upload request.
- **File Signature Validation:** Inspect actual **magic bytes** (`file-type` or header signature check) for JPEG (`FF D8 FF`), PNG (`89 50 4E 47`), or WebP (`RIFF....WEBP`)—never trust `Content-Type` or filename extension.
- **Decompression Bomb & Pixel Limits:** Configure Sharp with `limitInputPixels: 100_000_000` (100 MP max, e.g., `10000x10000`) and `sequentialRead: true` to reject decompression bombs before full memory allocation.
- **Private Media Access:** `media-drafts` bucket has public access blocked. Authorized editors view drafts only via `apps/api`-generated **15-minute presigned GET URLs**.

### 1.5 Secrets, Redaction, Least Privilege & AI Safety

- **Secret Isolation:** `MONGODB_URI`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `ANTHROPIC_API_KEY`, and `SESSION_SECRET` live only in server-side `.env` (gitignored) read by `apps/api` and `apps/worker`. `apps/web` never receives backend secrets.
- **Sensitive-Data Redaction:** Pino logger configures `redact: ['req.headers.cookie', 'req.headers.authorization', '*.password', '*.passwordHash', '*.tokenHash', '*.apiKey']`.
- **Least-Privilege Access:**
  - MongoDB Atlas: Dedicated DB user scoped exclusively to `media_db` (`readWrite`), not project-wide admin.
  - Cloudflare R2: Scoped API token restricted to `media-drafts` and `media-assets` buckets only.
- **AI Prompt-Injection & SSRF Defense:** External web/RSS content is wrapped in `<untrusted_source_content>` delimiters; Claude has zero DB/filesystem/publishing tools and outputs Zod-validated JSON only. All external RSS/research URLs and redirects (max 3 hops) are validated for HTTPS-only and blocked against private/loopback/link-local IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.0.0/16`, `::1`).
- **Demo/Production Separation:** Independent `APP_ENV`, `DEMO_MODE`, and `AI_PROVIDER_ENABLED` flags prevent `DEMO_MODE` from initiating paid AI calls or exposing demo/simulated records in `APP_ENV=production`.
- **Audit Logging & Dependency Security:** All editorial state changes, settings updates, and role changes write to `audit_logs`. Lock dependencies via `package-lock.json` and run `npm.cmd audit` in CI/review gates.

---

## 2. System Reliability & Operations

### 2.1 Observability & Error Contracts

- **Standard Error Responses:** Uniform `{ error: { code, message, details?, requestId } }` JSON envelope; stack traces suppressed in production.
- **Structured Logging & Correlation IDs:** Pino logs JSON with `requestId` (HTTP `X-Request-Id` header) and `jobRunId` (Agenda worker runs) for end-to-end tracing.

### 2.2 Timeouts, Retries, Locking & Graceful Shutdown

- **Timeouts:** MongoDB `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 30000`; external HTTP/RSS/Claude calls wrapped in `AbortController` (30s–120s).
- **Controlled Retries & Backoff:** Transient external/R2/Claude 429/5xx errors retry up to 3 times with exponential backoff (`30s`, `2m`, `10m`); validation/budget errors fail fast.
- **Job Locking & Recovery:** Agenda `lockLifetime: 10 minutes` prevents duplicate execution; on `SIGINT`/`SIGTERM`, `apps/worker` calls `agenda.stop()` and `mongoose.disconnect()` cleanly. Stale locks auto-recover on restart.
- **Database Recovery:** Mongoose reconnects automatically on transient Atlas M0 drops; `apps/api` returns `503 Service Unavailable` on `/ready` while disconnected.

### 2.3 Failure Handling & Degradation

- **Manual CMS Independence:** If Claude, Google Trends, R2, or `apps/worker` is degraded, manual text drafting, review, and publishing continue unaffected (media upload degrades gracefully with clear `503` feedback if R2 is unreachable).
- **Partial Publishing / Media Failures:** Idempotent `CopyObject` promotion (`media-drafts` -> `media-assets`) ensures safe retries; failed draft-key cleanup is swept asynchronously.
- **Health & Readiness Endpoints:**
  - `GET /api/v1/health` — Liveness (`200 OK`, process uptime).
  - `GET /api/v1/ready` — Readiness (verifies MongoDB ping + R2 config; returns `503` if DB down).

### 2.4 Free-Tier & Backup Strategy

- **Atlas M0 (512 MB) & R2 Cost Guard:** Connection pools capped (`maxPoolSize: 10` API, `5` worker); TTL indexes (BSON `Date` only) prune operational logs/sessions/topics while preserving published/approved revisions; R2 operations minimized via immutable `v{assetVersion}` WebP caching (`Cache-Control: public, max-age=31536000, immutable` on `media-assets`).
- **Backup & Restoration Testing:** Do **not** assume automatic MongoDB Atlas M0 backups are available. Use documented `mongodump` and `mongorestore` scripts paired with R2 `media-assets` / `media-drafts` manifest sync, stored securely with access controls and encryption, run weekly and before schema changes (30-day retention), and tested via restoration drills verifying MongoDB-to-R2 consistency before MVP release (Phase 12).
