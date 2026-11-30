# Public Website Architecture

Phase 06 keeps the browser on the Next.js application and proxies `/api/*` to the Express API. The web workspace never imports the domain or database packages. Express is the authentication and public-data authority; `PublicArticleService` is the shared domain read model.

## Data flow

1. Editors create, review, approve and publish through the existing CMS.
2. Publication writes an immutable `article_versions` snapshot and sets `articles.publishedVersion`.
3. Every public query starts from `article_versions`, joins the master article, and requires `status=PUBLISHED` plus an exact `publishedVersion === versionNumber` match.
4. DTO enrichment projects only active public taxonomy, public author fields, and rights-cleared media.
5. Next.js Server Components request DTOs from `/api/v1/public/*`; interactive search, preview, bookmark, share and newsletter controls are narrow Client Components.

Production excludes `isDemo` articles. The homepage has professional empty and API-unavailable states and never substitutes mock news.

## Editorial presentation

`article_presentations` stores homepage visibility, feature/breaking/editorial-selection rank and explicit related-story IDs separately from editorial revisions. Only users with `article:publish` permission may update it through the audited Homepage Desk. Public resolution still rechecks the current published snapshot, so a placement cannot publish or resurrect content.

Without explicit presentation data, featured snapshot flags are used, followed by publication recency. “Trending” is labeled as an editorial selection; no traffic or popularity claim is made.

## Media

The public DTO accepts only an approved `media-assets` object with `public_library` visibility, completed processing, verified and unexpired rights, and a public URL. One optimized WebP is reused with CSS aspect ratios and focal positioning. Missing or revoked media renders a reserved-dimension placeholder.

## Operational boundaries

- Manual CMS and public reading work with AI and the worker disabled.
- No live ads, payments, marketing delivery or external search service are enabled.
- Agenda remains a persistent worker concern and is not part of a serverless web deployment.
- Public cache entries are revalidated on every request until a signed cross-service purge mechanism exists.
