# Public Route Reference

| Route                                                             | Purpose                                  | Indexing                                |
| ----------------------------------------------------------------- | ---------------------------------------- | --------------------------------------- |
| `/`                                                               | Dynamic homepage                         | Production only when demo mode is off   |
| `/articles/[slug]`                                                | Canonical immutable article page         | Eligible published content only         |
| `/category/[slug]`                                                | Active category archive                  | Eligible pages                          |
| `/celebrity/[slug]`                                               | CMS-maintained profile and coverage      | Eligible pages                          |
| `/tag/[slug]`                                                     | Non-empty tag archive                    | Empty pages return 404                  |
| `/author/[slug]`                                                  | Public author profile and published work | Authors with eligible work only         |
| `/search?q=`                                                      | Bounded public search                    | `noindex,follow`                        |
| `/saved`                                                          | Authenticated bookmarks                  | Noindex                                 |
| `/plus`                                                           | Demonstration membership explanation     | No production entitlement claim         |
| `/newsletters`                                                    | Newsletter foundation                    | No delivery claim                       |
| `/about`, `/editorial-standards`, `/corrections`, `/image-rights` | Editorial information                    | Production policy dependent             |
| `/privacy`, `/terms`, `/contact`                                  | Prelaunch information                    | Must be operator-reviewed before launch |

`robots.txt` blocks the whole demo/non-production site. In production it blocks admin, auth, account, saved, search and design-system routes. `sitemap.xml` is empty outside non-demo production and lists the homepage, active categories and eligible articles in production.

The only canonical article convention is `/articles/[slug]`. Slug changes require a future persistent redirect registry before they are allowed in production.
