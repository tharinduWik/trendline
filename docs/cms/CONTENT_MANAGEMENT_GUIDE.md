# Trendline Content & Taxonomy Management Guide

## 1. Overview

Taxonomies in Trendline organize entertainment content for editorial indexing, search optimization, and visitor discovery. The CMS manages four distinct taxonomy dimensions:

1. **Categories:** Primary editorial verticals (e.g., Movies, Television, Music, Awards, Celebrity Style, Breaking News).
2. **Tags:** Granular, normalized keywords (e.g., `box-office`, `red-carpet`, `emmys-2027`).
3. **Celebrities:** Canonical entities linking articles to individual public figures with structured bio, social links, and net worth data.
4. **Authors & Bylines:** Editorial staff profiles with safe public projections (excluding internal emails and role identifiers).

---

## 2. Category Management (`/admin/categories`)

### 2.1 Category Properties

- **Name:** Primary display label (e.g., "Hollywood Spotlight").
- **Slug:** URL-safe identifier (e.g., `hollywood-spotlight`). Must be unique across active categories.
- **Description:** Contextual summary displayed on the category landing page.
- **Color Accent:** Hex color code used in badge pills and category headers.
- **Display Order:** Numerical sort priority.
- **Active Status:** Toggles visibility on navigation menus.

### 2.2 Referential Integrity & Deletion Safeguard

To prevent orphan articles and broken category routes:

- Deleting a category (`DELETE /api/v1/editorial/categories/:id`) performs an atomic check against the `articles` collection.
- If **any** article references the `categoryId`, the API rejects the deletion with **HTTP 409 Conflict**:
  > _"Cannot delete category: 14 articles are currently assigned to it. Reassign these articles first."_

---

## 3. Tag Management (`/admin/tags`)

### 3.1 Normalization Engine

Tags undergo strict normalization in `taxonomyService.upsertTag()`:

- Automatically trimmed of leading and trailing whitespace.
- Converted to lowercase.
- Stripped of special characters and symbols (`#`, `@`, `!`, `?`).
- Replaced spaces with hyphens.

### 3.2 Usage Tracking

Each tag document maintains a `usageCount` integer incremented/decremented when articles are tagged or untagged. Editors can search, sort by popularity, and merge redundant tags.

---

## 4. Celebrity Entity Management (`/admin/celebrities`)

The Celebrity registry provides canonical entity profiles:

- **Full Legal & Stage Name:** Canonical name used in search indexing.
- **URL Slug:** Unique slug for `/celebrity/[slug]` profile pages.
- **Bio & Summary:** Curated biographical summary.
- **Known For & Occupations:** Array of roles (e.g., Actor, Producer, Director, Musician).
- **Social Profiles:** Verified social links (Instagram, X, IMDb).
- **Featured Toggle:** Highlights prominent A-list celebrities on the trending bar.

---

## 5. Author Bylines & Security Projection

Editorial staff accounts require strict public projection safeguards:

- **Internal vs. Public Attributes:** While the database stores administrative user records (containing hashed passwords, Better Auth sessions, system roles, and verified internal emails), public and editorial author byline endpoints (`GET /api/v1/editorial/authors`) project **only safe public fields**:
  - `_id`, `name`, `slug`, `bio`, `avatarUrl`, `socialLinks`.
- **Email Redaction:** Internal staff emails are stripped to prevent phishing and scraping attacks.
- **Role Isolation:** System administrative permissions are never leaked into public bylines.
