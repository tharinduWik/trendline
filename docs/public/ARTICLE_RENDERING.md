# Article Rendering

The canonical page renders the exact immutable published snapshot. The mutable master article is used only to verify publication state/version and provide publication/correction timestamps.

Tiptap JSON is rendered through the domain allowlist sanitizer. Text is escaped; only approved nodes and marks are emitted; links require HTTP(S). The server does not insert the article body into `NewsArticle` JSON-LD. Unauthorized premium responses omit both `bodyHtml` and `bodyJson` before serialization.

The page includes headline, subtitle, summary, category, public author, publication/update time, read time, featured image metadata, correction notice, source references, tags, related people, related articles, bookmark/share controls, newsletter foundation and reserved ad positions. Public image attribution and caption travel in the safe DTO.

Quick Preview uses the accessible dialog primitive already in the design system. It shows only card/excerpt data, retains a crawlable canonical link, traps/restores focus, supports Escape, and contains no advertisement component.

Related stories are ordered as: explicit eligible relationships, shared category, shared celebrity, shared tags, then recency within those bounded result sets. The current article and ineligible content are removed.
