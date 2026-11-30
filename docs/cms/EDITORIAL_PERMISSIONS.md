# Trendline Editorial Permissions & Separation of Duties Matrix

## 1. Role-Based Access Control (RBAC) Architecture

Trendline decouples administrative authorization **roles** from subscription/monetization entitlements. Access to the Newsroom CMS is strictly limited to authenticated staff members holding authorized roles.

### Newsroom Roles

1. **`super_admin`:** System owner; possesses absolute administrative capabilities, emergency override privileges, role elevation authority, and system auditing rights.
2. **`admin`:** Newsroom director / managing editor; manages taxonomies, assigns authors, creates and edits all articles, approves revisions, and inspects audit trails.
3. **`editor`:** Senior editorial staff; reviews submissions, issues revision requests, approves exact article versions, manages categories and tags.
4. **`writer`:** Staff journalist or contributor; creates stories, writes rich-text drafts, cites sources, configures SEO tags, and submits stories for editorial review.
5. **`subscriber` / `guest`:** Public audiences. **Zero access** to newsroom endpoints or preview routes.

---

## 2. Granular Permissions Matrix

| Permission String              | Description                                | `writer` | `editor` | `admin` | `super_admin` |
| ------------------------------ | ------------------------------------------ | :------: | :------: | :-----: | :-----------: |
| `PERMISSIONS.ARTICLE_READ`     | View articles in dashboard and lists       |   Yes    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_CREATE`   | Create manual article drafts               |   Yes    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_EDIT_OWN` | Edit and autosave own drafts               |   Yes    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_EDIT_ALL` | Edit drafts written by any staff member    |    No    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_SUBMIT`   | Submit draft to review desk                |   Yes    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_REVIEW`   | Issue change requests or approve revisions |    No    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_PUBLISH`  | Push approved stories live (Phase 06)      |    No    |    No    |   Yes   |      Yes      |
| `PERMISSIONS.ARTICLE_DELETE`   | Delete draft or archived stories           |    No    |    No    |   Yes   |      Yes      |
| `PERMISSIONS.TAXONOMY_MANAGE`  | Create/edit categories, tags, celebrities  |    No    |   Yes    |   Yes   |      Yes      |
| `PERMISSIONS.TAXONOMY_DELETE`  | Permanently delete categories or tags      |    No    |    No    |   Yes   |      Yes      |
| `PERMISSIONS.AUDIT_LOG_READ`   | Access newsroom audit logs                 |    No    |    No    |   Yes   |      Yes      |
| `PERMISSIONS.USER_MANAGE`      | Elevate user roles or provision staff      |    No    |    No    |   No    |      Yes      |

---

## 3. Separation of Duties Policy & Governance

To enforce high journalistic ethics and prevent conflict of interest:

### Policy Rule 1: No Self-Review

- An author cannot review their own submission.
- If `article.authorId === actor.id`, calls to `POST .../review/request-changes` are rejected with **HTTP 403 Forbidden**.
- **Rationale:** Prevents writers from simulating or altering editorial review records without independent oversight.

### Policy Rule 2: No Self-Approval

- An author cannot approve their own submission, even if they hold the `editor` or `admin` role.
- If `article.authorId === actor.id`, calls to `POST .../review/approve` are rejected with **HTTP 403 Forbidden**.
- **Exception:** Only `super_admin` accounts hold the `super_admin` role claim to self-approve in high-priority breaking news scenarios.
- **Rationale:** Guarantees that at least two distinct individuals review every piece of entertainment journalism before it can advance toward publication.

### Policy Rule 3: Approval Invalidation on Subsequent Edit

- If an article with status `APPROVED` is edited and saved by any user, its status is immediately reset to `DRAFT`.
- The `approvedVersion` timestamp is invalidated.
- **Rationale:** Eliminates the vulnerability where an article is approved and subsequently modified with unreviewed defamatory or unauthorized content prior to publication.
