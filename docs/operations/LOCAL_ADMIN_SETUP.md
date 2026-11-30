# Local Administrator Setup & Operator Instructions — Trendline (Phase 03B)

This guide provides exact, step-by-step PowerShell commands for operators to initialize the database, seed reference data, provision a local super administrator, start the application, and execute test suites.

---

## 1. Prerequisites & Environment Variables

Ensure `.env` exists in the repository root and contains the necessary configuration (without committing secrets to source control):

```env
# Application Core
APP_ENV=development
APP_ORIGIN=http://localhost:3000
PORT_WEB=3000
PORT_API=4000

# Better Auth Configuration
BETTER_AUTH_SECRET=<32_character_cryptographic_secret>
BETTER_AUTH_URL=http://localhost:3000

# Cloud Database & Storage Connectivity
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/media_db
R2_ACCOUNT_ID=<cloudflare_account_id>
R2_ACCESS_KEY_ID=<cloudflare_access_key>
R2_SECRET_ACCESS_KEY=<cloudflare_secret_key>
R2_PUBLIC_BUCKET_NAME=media-assets
R2_PRIVATE_BUCKET_NAME=media-drafts
```

> [!WARNING]
> If any MongoDB Atlas or Cloudflare R2 credentials were historically exposed in logs or documentation, replace and rotate them immediately in the Atlas and Cloudflare dashboards before staging deployment.

---

## 2. Exact PowerShell Operational Commands

### 2.1 Database Index Synchronization & Reference Data Seeding

To idempotently synchronize all 20 collection indexes and seed standard entertainment categories, subscription tiers, system branding, and conservative automation defaults:

```powershell
npm.cmd run db:init
```

To re-seed or verify reference data without modifying existing records:

```powershell
npm.cmd run db:seed
```

---

### 2.2 Provisioning the Initial Super Administrator

To provision a local `super_admin` account (or promote an existing reader account):

```powershell
$env:ADMIN_EMAIL="admin@trendline.news"
$env:ADMIN_NAME="Editorial Admin"
$env:ADMIN_PASSWORD="AdminPassword123!Secure"
npm.cmd run bootstrap:admin
```

_Note: The password must be at least 12 characters long. If environment variables are omitted, the script prompts for credentials interactively._

---

### 2.3 Starting the Full Application

To run the Express backend (`localhost:4000`), Next.js frontend (`localhost:3000`), and Agenda worker concurrently:

```powershell
npm.cmd run dev
```

Or to run production-compiled builds locally:

```powershell
npm.cmd run build
npm.cmd run dev
```

---

### 2.4 Opening the Application & Admin Portal

1. Open your browser and navigate to `http://localhost:3000/login`.
2. Enter the administrator email and password provisioned in step 2.2.
3. Once authenticated, click the **Editorial Portal** button in the header or navigate directly to `http://localhost:3000/admin`.
4. From the Command Center, you can review KPI telemetry, assign newsroom roles (`writer`, `editor`, `admin`), and review security audit logs.

---

### 2.5 Testing Reader Registration Manually

1. Open an incognito browser window and navigate to `http://localhost:3000/register`.
2. Fill out the reader registration form with a test email.
3. Submit the form to verify redirect to `/login?registered=true`.
4. Sign in as the new reader; verify that attempting to access `http://localhost:3000/admin` is immediately rejected.

---

### 2.6 Executing Automated Verification Suites

Execute the comprehensive test suites across the monorepo:

```powershell
# 1. TypeScript Static Typecheck across all workspaces
npm.cmd run typecheck

# 2. Fast Unit Tests (RBAC matrix, database models, currency, image processor)
npm.cmd run test

# 3. Supertest API Integration Tests (auth endpoints, health, readiness, error envelopes)
npm.cmd run test:integration

# 4. Playwright Browser-Based End-to-End Workflow Tests
npm.cmd run test:e2e

# 5. Cloud Connectivity Smoke Tests (MongoDB Atlas & Cloudflare R2)
npm.cmd run test:smoke

# 6. Prettier & ESLint Quality Gates
npm.cmd run lint
npm.cmd run format:check
```
