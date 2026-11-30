# Vercel Compatibility

Phase 06 prepares, but does not perform, a temporary Vercel deployment.

## Suggested temporary topology

Use two projects from the monorepo:

1. Web: root `apps/web`, Next.js build, with `API_INTERNAL_URL` pointing to the API project.
2. API: root `apps/api`, using `api/index.ts` and `vercel.json`. The handler reuses the Mongoose connection within a warm function and uses a conservative pool.

The web rewrite preserves browser same-origin `/api/*` calls. Verify cookie host, `BETTER_AUTH_URL`, `APP_ORIGIN`, trusted origins and forwarded host/protocol on a protected preview before exposing it publicly.

## Required environment

Configure server-only MongoDB, Better Auth and R2 values in the hosting control plane. Configure `NEXT_PUBLIC_SITE_URL` only with the public origin. Never copy `.env` into an artifact. Rotate credentials that have ever been exposed before an internet-facing release.

## Restrictions and blockers

- Agenda cannot run reliably in a request function; deploy the worker separately on the future Docker VPS and keep automation disabled on Vercel.
- In-memory search/newsletter rate limits are per instance. Production needs an approved shared limiter or platform firewall rule.
- Image upload/Sharp duration and request-size limits must be tested against the selected Vercel plan; direct-to-R2 upload is the likely production refinement.
- Public R2 CORS/custom-domain configuration and Atlas network policy require operator approval.
- The API serverless adapter is compile-checked locally but must receive a protected preview smoke test.

The future VPS topology remains three processes (`web`, `api`, `worker`) behind a same-origin reverse proxy with MongoDB Atlas and R2 externalized.
