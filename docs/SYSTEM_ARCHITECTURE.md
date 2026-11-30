# Trendline — System Architecture

## 1. Architectural Style & Principles

Trendline is designed as a **Modular Monolith API + Next.js Frontend + Independent Background Worker** within a **TypeScript npm workspaces monorepo**.

- **Pragmatic Modularity:** Domain logic is cleanly separated into modules inside `apps/api` without premature microservices, message brokers, or Redis.
- **Single Source of Truth:** `apps/api` owns all business logic, authentication, authorization, and state mutations. `apps/web` is a presentation and BFF/proxy layer. `apps/worker` executes scheduled/async jobs using the same `packages/database` models and domain services.
- **Centralized Branding:** Site name, tagline, logo, theme colors, and domain are centralized in `packages/config` (with optional runtime overrides in `system_settings`) so rebranding requires zero infrastructure changes.

---

## 2. Environment & Runtime Compatibility

### 2.1 Local Development Environment (Inspected)

- **OS:** Windows
- **Repository:** `C:\Users\wikasith\Documents\GitHub\trendline` (`main` branch, clean/empty initial state)
- **Installed Node.js:** `v26.13.1` | **npm:** `11.20.0` (Note: use `npm.cmd` in PowerShell if execution policy blocks `npm.ps1`).

### 2.2 Node.js LTS Recommendation & Dependency Compatibility

- **Node.js 26 ("Lithium")** entered **Active LTS** on October 28, 2026 (EOL: April 30, 2029). **Node.js 24 ("Krypton")** is in **Maintenance LTS** (EOL: April 30, 2028).
- **Recommendation:** Target **Node.js 26.x LTS** (`"engines": { "node": ">=24.0.0 <27.0.0" }`) for both local development and future Docker/VPS production images.
- **Native Addon & Auth Check:** `sharp` (libvips) is the primary native dependency, and `better-auth` requires ES Modules (`"type": "module"`). During Phase 01 scaffolding, verify prebuilt `sharp` binaries, `better-auth` + `@better-auth/mongo-adapter`, `mongoose`, and `agenda` resolve cleanly on Windows + Node 26; if any native addon lacks Node 26 prebuilds, Node 24 LTS is the immediate compatible fallback. Avoid native password-hashing addons (`bcrypt`).

---

## 3. Monorepo Structure & Dependency Direction

The proposed monorepo structure is streamlined to avoid unnecessary package proliferation:

```text
trendline/
├── apps/
│   ├── web/          # Next.js App Router (Public site, Admin portal, /api/* rewrite proxy)
│   ├── api/          # Express.js REST API (Auth, CMS, Public API, Media, AI orchestration)
│   └── worker/       # Independent Node.js worker (Agenda + MongoDB jobs)
├── packages/
│   ├── shared/       # Shared TypeScript types, Zod schemas, constants, error codes
│   ├── config/       # Env validation (Zod), centralized branding config, demo/prod controls
│   ├── database/     # Mongoose connection, schemas, models, indexes
│   └── domain/       # Authoritative shared business services (publishing, AI gen, media promo, budgets)
├── docs/             # Architecture & product documentation
├── tests/            # Cross-app integration (Supertest/Vitest) & E2E (Playwright)
└── package.json      # npm workspaces root
```

### 3.1 Dependency Direction (Strict DAG)

Dependencies flow strictly downward—no circular imports and no direct `apps/*` to `apps/*` imports:

```text
apps/web  ──────────────────────────▶ packages/config ──▶ packages/shared
apps/api  ──┐
apps/worker ┴──▶ packages/domain ──▶ packages/database ──▶ packages/config ──▶ packages/shared
```

_(Note: `apps/web` only imports `packages/shared` and `packages/config`—it **never** imports `packages/domain`, `packages/database`, or connects to MongoDB/R2 directly. Both `apps/api` and `apps/worker` reuse `packages/domain` so business logic is never duplicated.)_

---

## 4. High-Level System Architecture

```mermaid
flowchart LR
    User["Reader / Editor Browser"] -->|HTTPS / Same-Origin| Web["apps/web (Next.js App Router)"]
    Web -->|SSR Fetch & /api/* Rewrite| API["apps/api (Express.js REST API)"]
    API -->|Mongoose| Mongo[("MongoDB Atlas\n(media_db)")]
    API -->|S3 SDK + Sharp| R2Drafts[("Cloudflare R2\nmedia-drafts (Private)")]
    API -->|S3 SDK Promote| R2Public[("Cloudflare R2\nmedia-assets (Public CDN)")]
    API -->|AIProvider Interface| AI["Anthropic Claude API\n(or MockAIProvider)"]
    Worker["apps/worker (Node + Agenda)"] -->|Poll & Lock Jobs| Mongo
    Worker -->|Fetch Trends & RSS| Sources["Google Trends US / RSS"]
    Worker -->|AIProvider Interface| AI
    User -->|Public Images| R2Public
```

---

## 5. Application Responsibilities & Boundaries

### 5.1 `apps/web` (Next.js App Router)

- **Public Website:** Server-rendered (SSR/ISR) Discovery Feed, accessible Quick Preview Modal, and SEO-optimized Full Article pages (`/articles/[slug]`), category/celebrity pages, search, and simulated subscription/ad views.
- **Admin Portal:** Client-interactive editorial workspace (`/admin/*`) with Tiptap rich-text editor, media uploader, review queue, trend discovery, job monitor, AI usage dashboard, and system settings.
- **Same-Origin Proxy:** Next.js `rewrites` route `/api/*` to `apps/api` (`http://localhost:4000/api/*` locally). This keeps all auth cookies first-party (`SameSite=Lax`) and eliminates CORS complexity.

### 5.2 `apps/api` (Express.js Modular Monolith)

- **Domain Modules:** `auth`, `articles`, `editorial`, `media`, `discovery`, `taxonomies` (categories/celebrities), `subscriptions`, `analytics`, `admin` (settings, audit, AI usage, jobs).
- **Validation & Logging:** Zod middleware validates `body`, `query`, and `params`; Pino provides structured JSON logging with `requestId` correlation.
- **Media Pipeline:** Accepts multipart uploads (memory-bounded, MIME/magic-byte checked), processes images with `sharp` (WebP conversion, EXIF strip, `thumb`/`card`/`hero` variants), and stores unpublished images in `media-drafts`. Upon approval/publish, promotes assets to `media-assets`.
- **AI Orchestration:** Uses an `AIProvider` interface (`MockAIProvider` in free/dev mode; `AnthropicClaudeProvider` with Claude Web Search in live mode) and logs every call to `api_usage`.

### 5.3 `apps/worker` (Independent Background Worker)

- **Job Engine:** Uses **Agenda** backed by MongoDB (`agendaJobs` collection), eliminating Redis.
- **Core Jobs:**
  1. `discover-us-trends`: Polls Google Trends US + configured RSS feeds on a configurable cron schedule, deduplicates, and writes to `trending_topics`.
  2. `generate-ai-draft`: Triggered manually from Admin or via optional daily auto-draft schedule; researches a topic via `AIProvider` and creates a `draft` article for human review.
  3. `aggregate-daily-metrics` / `cleanup-retention`: Rolls up metrics and prunes expired temporary records if needed beyond TTL indexes.
- **Communication:** `apps/api` enqueues/triggers Agenda jobs via MongoDB; `apps/worker` claims and executes them, writing execution summaries to `job_runs`.

---

## 6. Authentication & Authorization Architecture

- **Authoritative Owner:** `apps/api` is the single authority for authentication and session state.
- **Mechanism:** **Better Auth** (`better-auth` + `@better-auth/mongo-adapter` mounted on `apps/api` via `toNodeHandler` at `/api/auth/*` before `express.json()`), sharing the MongoDB client. Delivers `HttpOnly; SameSite=Lax; Path=/` cookies (`Secure` in production) with built-in session expiration, revocation, rotation, CSRF origin checks, and login rate limiting.
- **Role vs. Entitlement Separation:** Authorization `role` (`reader`, `editor`, `admin`) is stored independently of `subscriptions` (`Trendline Free` vs `Trendline Plus`). A simulated subscription **never** modifies or overwrites `role`.
- **Same-Origin SSR:** `apps/web` proxies `/api/*` to `apps/api` (`http://localhost:4000`) and forwards the `Cookie` header during SSR fetches.

---

## 7. Security, Error Handling & Deployment Topology

- **Independent Environment Controls:** `APP_ENV` (`development` | `demo` | `production`), `DEMO_MODE` (`true` | `false`), and `AI_PROVIDER_ENABLED` (`true` | `false`) are configured independently.
- **Standardized Dev Ports:** `apps/web` on `3000`, `apps/api` on `4000`, `apps/worker` as an independent background process.
- **Credential Isolation:** MongoDB Atlas URI, R2 keys, and Anthropic keys live strictly in local `.env` (gitignored) and are read only by `apps/api` and `apps/worker`. `apps/web` never receives backend secrets.
- **Error Handling:** Centralized Express error handler maps Zod errors (`400`), auth errors (`401`/`403`), missing resources (`404`), optimistic concurrency mismatches (`409`), and unexpected faults (`500`) to a uniform JSON envelope with `requestId` (never leaking stack traces in production).
- **Future Production Topology (Post-MVP):** Single VPS running Docker Compose (`caddy`/`nginx` reverse proxy -> `web` + `api` + `worker`) behind Cloudflare DNS & CDN.
