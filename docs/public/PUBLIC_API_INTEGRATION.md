# Public API Integration

Base path: `/api/v1/public`.

| Method and path               | Response                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| `GET /home`                   | Breaking, featured, editorial selections, premium previews, latest, categories and sections |
| `GET /articles`               | Bounded published cards with category/celebrity/tag/author filters                          |
| `GET /articles/:slug`         | Safe detail; body omitted when not entitled                                                 |
| `GET /articles/:slug/related` | Eligible related cards                                                                      |
| `GET /search?q=&page=&limit=` | MongoDB text-index results plus bounded taxonomy discovery                                  |
| `GET /categories`             | Active categories                                                                           |
| `GET /categories/:slug`       | Category and paginated articles                                                             |
| `GET /celebrities/:slug`      | Public CMS profile, safe headshot and articles                                              |
| `GET /tags/:slug`             | Non-empty tag archive                                                                       |
| `GET /authors/:slug`          | Public author fields and articles                                                           |
| `POST /newsletter`            | Consent-backed subscriber persistence; no mail delivery                                     |

Bookmark operations remain authenticated at `/api/v1/account/bookmarks`. Queries use Zod validation, limits of at most 50, projections, DTOs and publication checks. Search uses the `published_snapshot_search` text index and a per-process 60/minute development guard. Newsletter submission is limited to 5 per 15 minutes per process.

The compatibility `/api/v1/articles` routes remain anonymous-safe but new clients should use `/api/v1/public`.

Responses never include raw documents, draft body fields, private R2 keys, rights evidence, staff email/role fields, session data or secret material.
