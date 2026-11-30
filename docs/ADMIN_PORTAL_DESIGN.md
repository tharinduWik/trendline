# Trendline — Admin Newsroom Portal Design

**Phase:** 00B — Editorial CMS, AI Automation & Media Architecture  
**Route Prefix:** `/admin/*` (Next.js App Router, Tailwind CSS, shadcn/ui, Lucide icons, Tiptap)

---

## 1. Newsroom UX Principles

1. **Editorial Productivity First:** Minimize clicks between discovering a US trend, reviewing AI/manual content, clearing image rights, and publishing.
2. **Clear State & Provenance Badges:** Every article card/row clearly displays its `creationMethod` (`MANUAL` | `AI_ASSISTED` | `AUTOMATED`), editorial `status`, `version`, and `[DEMO]` indicator when Mock providers are active.
3. **Zero-Friction Manual Publishing:** Creating and publishing a manual article works identically even if `apps/worker` or Anthropic APIs are offline.

---

## 2. Navigation & Information Architecture

| Section                | Route                                             | Primary Purpose                                                                                                                                                         |
| :--------------------- | :------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**          | `/admin`                                          | KPIs (published today, pending review, scheduled, AI spend vs daily cap, worker health).                                                                                |
| **Discovery & Trends** | `/admin/discovery`                                | **Discover Latest News** button, candidate US topic list, observed trend signals, **Research & Generate Article** / **Create Manual Draft** actions.                    |
| **Editorial Queue**    | `/admin/articles`                                 | Filterable list across all 10 lifecycle states (`PENDING_REVIEW`, `DRAFT`, `CHANGES_REQUIRED`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, etc.).                             |
| **Article Editor**     | `/admin/articles/[id]`                            | Tiptap rich-text editor, metadata sidebar, source verification panel, image search suggestions, media picker, desktop/mobile preview, and workflow actions.             |
| **Media Library**      | `/admin/media`                                    | Manual upload modal (with rights/license form), celebrity-grouped grid, checksum duplicate alerts, usage history, replacement, and safe delete.                         |
| **Taxonomies**         | `/admin/celebrities`, `/admin/categories`         | Manage celebrity profiles/aliases and content verticals.                                                                                                                |
| **Automation & Jobs**  | `/admin/automation`                               | Cron schedule (`America/New_York`), RSS feed list, AI provider/model selector, spending limits, **Job History** (`job_runs`), and **AI Cost Monitoring** (`api_usage`). |
| **Users & System**     | `/admin/users`, `/admin/settings`, `/admin/audit` | RBAC user & simulated subscription management, centralized branding settings, and immutable audit log viewer.                                                           |

---

## 3. Key Workspace Screens

### 3.1 Discovery & Candidate Topics (`/admin/discovery`)

- **Top Action Bar:** **Discover Latest News** button (triggers `discover-us-trends` job and polls/streams `job_runs` status), active provider badge (`Mock` vs `Live`), and daily article cap counter (e.g., `3 / 10 today`).
- **Candidate List:** Shows topic title, observed trend signals (source, freshness, matched celebrities—no fabricated scores), duplicate status, and two actions: **Research & Generate Article** (`AI_ASSISTED`) or **Draft Manually** (`MANUAL`).

### 3.2 Article Editor & Review Workspace (`/admin/articles/[id]`)

A split-pane newsroom layout:

- **Left / Center (Editor Canvas):**
  - Headline, URL slug, homepage summary, Tiptap rich-text toolbar + body, inline image insertion, and autosave/dirty-state indicator.
  - **Desktop & Mobile Preview Drawer:** Renders exact Stage 2 (Quick Preview Modal) and Stage 3 (Full Article) layouts.
- **Right Sidebar (Tabbed Panels):**
  1. **Publish & Workflow:** Current state badge, version number, **Submit for Review**, **Approve** (locks `approvedVersion`), **Reject / Request Changes**, **Schedule** (date/time in `America/New_York`), **Publish Now**, **Unpublish**, **Archive**.
  2. **Sources & AI Quality:** Original source URLs with publication dates, Stage C validation report, and **Editorial Warnings** (rumors, conflicting reports, missing verification).
  3. **Image Search & Cover:** Displays Claude's `suggestedImageSubject` and 3–5 `imageSearchQueries` with **Copy**, **Search Wikimedia Commons**, **Search Openverse**, and **External Search** buttons, plus **Upload New Photo** / **Choose from Media Library**.
  4. **Metadata & SEO:** Category, Celebrities, Tags, Free/Premium toggle, Featured toggle, SEO Title, Meta Description, and **Revision History** (`article_versions` diff/restore).

### 3.3 Manual Media Upload & Rights Modal

- Enforces structured rights entry before an image can be marked `verified`:
  - Original Source URL, Photographer, Copyright Owner, License Type, License URL, Attribution text, Usage Restrictions, Modification Permissions, Capture Date, Alt Text, Caption.
- Displays an explicit compliance notice: _"External image search links are discovery aids only. Confirm commercial editorial rights before verifying."_
- Checks SHA-256 checksum on upload and offers to reuse an existing library asset if a duplicate is detected.
