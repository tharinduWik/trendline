# Caching and Performance

Public responses currently use `Cache-Control: public, max-age=0, must-revalidate`. This intentionally favors immediate unpublish/rights-revocation consistency over CDN hit rate. Authenticated or premium responses use `private, no-store` and `Vary: Cookie`.

A future cache layer may raise shared TTLs only after it provides signed invalidation on publish, unpublish, correction, presentation change and media-rights revocation. It must purge article, homepage, search/taxonomy and related-story keys as one operation.

Performance choices:

- Server Components for route data and metadata.
- Bounded aggregation and pagination.
- MongoDB text and filter indexes.
- Direct immutable public R2 WebP URLs; no request-time processing or duplicate Next image variants.
- Reserved image/ad dimensions and lazy off-screen images.
- Priority loading only for the primary hero.
- Small client islands for interaction.

Local navigation measurements are laboratory observations, not field Core Web Vitals. Production LCP/INP/CLS require deployment-like network throttling, representative R2 geography and real-user monitoring in Phase 11.
