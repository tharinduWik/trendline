# Trendline

> **Stay Ahead of What's Trending.**  
> AI-assisted celebrity news and entertainment publishing platform with human editorial approval.

Trendline is a commercial-grade, multi-stage digital media platform built with Next.js (App Router), Express.js (REST API), MongoDB Atlas, Cloudflare R2, and an independent background worker powered by Agenda.

---

## 1. Monorepo Structure

```text
trendline/
├── apps/
│   ├── web/            # Next.js 15 frontend & admin portal (Port 3000)
│   ├── api/            # Express.js REST API & domain controllers (Port 4000)
│   └── worker/         # Independent Node.js background worker (Agenda)
├── packages/
│   ├── shared/         # Shared TypeScript types, schemas, and constants
│   ├── config/         # Centralized Zod environment & branding configuration
│   ├── database/       # Mongoose connection pooling & persistence utilities
│   └── domain/         # Authoritative domain logic (R2 storage, Sharp image processing, budgets)
├── docs/               # Architecture documents (PRD, Architecture, DB, API, etc.)
│   └── implementation/ # Phase verification and implementation reports
├── tests/
│   ├── unit/           # Vitest unit tests
│   ├── integration/    # Supertest API integration tests
│   └── smoke/          # Opt-in cloud connectivity smoke tests
└── package.json        # Root npm workspaces configuration
```

---

## 2. Prerequisites

- **Node.js:** `v24.x` to `v26.x LTS` (Tested on `v26.13.1`)
- **npm:** `v10.0.0` or higher (Tested on `11.20.0`)
- **Operating System:** Windows, macOS, or Linux (On Windows PowerShell, use `npm.cmd` if script execution is restricted)

---

## 3. Getting Started

### 3.1 Installation

Clone the repository and install all workspace dependencies:

```bash
# On Windows PowerShell
npm.cmd install

# On macOS / Linux
npm install
```

### 3.2 Environment Configuration

Copy the template configuration to create your local `.env` file:

```bash
# On Windows PowerShell
Copy-Item .env.example .env

# On macOS / Linux
cp .env.example .env
```

Open `.env` and configure credentials:

- **MongoDB Atlas:** Set `MONGODB_URI` (`mongodb+srv://...`)
- **Cloudflare R2:** Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
- **Session Security:** Set `BETTER_AUTH_SECRET` (minimum 32 characters)

_(Note: In development and demo mode, all cloud credentials can be left blank; the application starts in offline mock mode)._

---

## 4. Development Commands

| Command                        | Description                                                       |
| :----------------------------- | :---------------------------------------------------------------- |
| `npm.cmd run dev`              | Starts all local processes concurrently (`web`, `api`, `worker`)  |
| `npm.cmd run dev:web`          | Starts Next.js frontend only on `http://localhost:3000`           |
| `npm.cmd run dev:api`          | Starts Express REST API on `http://localhost:4000`                |
| `npm.cmd run dev:worker`       | Starts background worker process                                  |
| `npm.cmd run build`            | Builds packages and production bundles                            |
| `npm.cmd run typecheck`        | Runs strict TypeScript verification across all workspaces         |
| `npm.cmd run lint`             | Runs ESLint                                                       |
| `npm.cmd run format`           | Runs Prettier auto-formatter                                      |
| `npm.cmd run test`             | Runs unit tests via Vitest                                        |
| `npm.cmd run test:integration` | Runs API integration tests via Supertest & Vitest                 |
| `npm.cmd run test:smoke`       | Runs opt-in MongoDB Atlas & Cloudflare R2 connectivity smoke test |

---

## 5. Architecture & Security Highlights

1. **Same-Origin Proxy:** The browser connects exclusively to `http://localhost:3000`. Requests to `/api/*` are securely proxied by Next.js to Express (`http://localhost:4000/api/*`). The browser never contacts MongoDB or handles Cloudflare R2 credentials.
2. **Authoritative Auth & RBAC:** Sessions are managed by Better Auth with `HttpOnly; SameSite=Lax` cookies. User roles (`reader`, `editor`, `admin`) are strictly independent of subscription entitlements.
3. **Manual CMS Independence:** Manual article drafting, review, media uploading, and publishing function with zero dependencies on external AI services or workers.
4. **Media Security & Decompression Bomb Protection:** Cloudflare `media-drafts` images are private. Sharp validates magic bytes and enforces a 100 megapixel ceiling to prevent decompression bombs.
5. **Persistent Atomic Budgets:** Daily and monthly AI budgets are tracked in MongoDB using integer micro-USD (`1 USD = 1,000,000 microUsd`) to eliminate floating-point accounting drift.

---

## 6. Testing & Cloud Smoke Checks

Automated unit and integration tests run offline without requiring live credentials:

```bash
npm.cmd run test
npm.cmd run test:integration
```

To verify live MongoDB Atlas and Cloudflare R2 connectivity using rotated credentials:

```bash
npm.cmd run test:smoke
```

_(The smoke test performs a ping and temporary isolated write/delete, cleaning up after itself and never exposing credentials)._
