# Trendline Component Catalog & UI Inventory

**Version:** 1.0  
**Phase:** 02 — Premium Branding & Professional Design System  
**Status:** Approved & Implemented  
**Date:** November 2026

---

## 1. Brand Components

### 1.1 `BrandLogo`

- **Location:** `apps/web/src/components/brand/BrandLogo.tsx`
- **Purpose:** Renders the authoritative Trendline SVG wordmark or velocity monogram with theme support.
- **Props:**
  ```typescript
  interface BrandLogoProps {
    variant?: 'full' | 'compact' | 'symbol' | 'wordmark';
    className?: string;
  }
  ```
- **Variants:**
  - `full`: Complete velocity monogram icon + "Trendline" wordmark.
  - `symbol`: Standalone velocity monogram icon (for compact headers and mobile navigation).
  - `wordmark`: High-authority typography only.
  - `compact`: Scaled-down header format.
- **Accessibility:** Wrapped in a semantic `<Link>` with `aria-label="Trendline Home"`.

---

## 2. General UI Primitives

### 2.1 `Button`

- **Location:** `apps/web/src/components/ui/Button.tsx`
- **Purpose:** Primary user action trigger across all public and administrative interfaces.
- **Variants:** `default` (ink black), `secondary` (subtle gray), `outline` (crisp 1px border), `ghost` (borderless hover), `crimson` (breaking news urgency), `gold` (Trendline Plus premium), `destructive` (red alert).
- **Sizes:** `sm`, `md`, `lg`, `icon`.
- **States:** Default, hover, active (`scale-[0.98]`), focus-visible ring, disabled, and `isLoading` with animated SVG spinner.

### 2.2 `Badge`

- **Location:** `apps/web/src/components/ui/Badge.tsx`
- **Purpose:** Editorial taxonomy markers, creation method tags, breaking indicators, and workflow chips.
- **Variants:** `category` (black ink / hover crimson), `breaking` (pulsing red-600), `gold` (amber Trendline Plus), `success` (emerald verified), `warning` (amber review), `outline`, `secondary`.

### 2.3 `Input`, `Select`, `Checkbox`

- **Location:** `apps/web/src/components/ui/Input.tsx`, `Select.tsx`, `Checkbox.tsx`
- **Purpose:** High-legibility form controls for editorial authoring, newsletter signup, and admin filtering.
- **Features:** Accessible label association (`htmlFor`), validation error state, helper text, and 2px focus ring.

### 2.4 `Dialog`

- **Location:** `apps/web/src/components/ui/Dialog.tsx`
- **Purpose:** Accessible modal dialog for search overlay, article quick preview, and image inspection.
- **Features:** Keyboard `Esc` listener, backdrop click dismissal, body scroll lock, focus trap, and smooth fade-in animation.

### 2.5 `DropdownMenu`

- **Location:** `apps/web/src/components/ui/DropdownMenu.tsx`
- **Purpose:** Contextual action menus for article management, sharing, and filter options.
- **Features:** Click-outside auto-dismissal, keyboard navigation, and destructive action styling.

### 2.6 `Table` & `Pagination`

- **Location:** `apps/web/src/components/ui/Table.tsx`, `Pagination.tsx`
- **Purpose:** Data presentation for editorial review queues, media asset libraries, and analytics tables.
- **Features:** Generic type parameter `TableProps<T>`, column alignment (`left`, `center`, `right`), custom cell renderers, and accessible pagination.

### 2.7 `Tooltip`

- **Location:** `apps/web/src/components/ui/Tooltip.tsx`
- **Purpose:** Contextual micro-information for icons, rights verification badges, and AI budget metrics.
- **Features:** Delay timer, position anchoring (`top`, `bottom`, `left`, `right`), `role="tooltip"`.

### 2.8 `Toast`

- **Location:** `apps/web/src/components/ui/Toast.tsx`
- **Purpose:** Non-intrusive feedback for autosave, copy-to-clipboard, and editorial validation alerts.
- **Types:** `success`, `error`, `warning`, `info`.

### 2.9 `Skeleton`, `EmptyState`, `ErrorState`

- **Location:** `apps/web/src/components/ui/Skeleton.tsx`, `EmptyState.tsx`, `ErrorState.tsx`
- **Purpose:** Asynchronous loading states and robust recovery screens for empty feeds or network disruptions.

---

## 3. Public Editorial Components

### 3.1 `ArticleCard`

- **Location:** `apps/web/src/components/editorial/ArticleCard.tsx`
- **Purpose:** The fundamental atomic unit of content discovery on Trendline.
- **Variants:**
  - `featured`: Large 12-column hero spotlight with full 16:9 media, summary, and action bar.
  - `standard`: Classic vertical news card with top media, headline, excerpt, and author byline.
  - `horizontal`: Compact desktop row with left-aligned thumbnail (used in lead secondary columns).
  - `compact`: Text-forward sidebar item with bold rank numbering ($1\text{--}5$).
- **Features:** One-click quick preview trigger, bookmark toggle, share-to-clipboard with toast confirmation, and reading time estimation.

### 3.2 `AdPlaceholder`

- **Location:** `apps/web/src/components/editorial/AdPlaceholder.tsx`
- **Purpose:** Pre-allocated, CLS-guarded containers for future Google AdSense monetization.
- **Supported Formats:**
  - `leaderboard`: $728\times 90\text{ px}$
  - `rectangle`: $300\times 250\text{ px}$
  - `billboard`: $970\times 250\text{ px}$
  - `halfpage`: $300\times 600\text{ px}$
  - `mobile-banner`: $320\times 50\text{ px}$
- **Compliance:** Includes required "ADVERTISEMENT — DEMO PLACEMENT" disclosure.

### 3.3 `SiteHeader` & `SiteFooter`

- **Location:** `apps/web/src/components/editorial/SiteHeader.tsx`, `SiteFooter.tsx`
- **Purpose:** Complete responsive site navigation, search trigger, mobile drawer, category menu, and legal compliance footer.

### 3.4 `BreakingNewsTicker`

- **Location:** `apps/web/src/components/editorial/BreakingNewsTicker.tsx`
- **Purpose:** High-visibility urgent headline ribbon at the top of the viewport with step controls.

### 3.5 `ArticlePreviewModal`

- **Location:** `apps/web/src/components/editorial/ArticlePreviewModal.tsx`
- **Purpose:** High-speed, low-friction article reading overlay satisfying Phase 00B Stage 2 quick preview requirements without forcing a full page reload.

### 3.6 `NewsletterCTA` & `PremiumBanner`

- **Location:** `apps/web/src/components/editorial/NewsletterCTA.tsx`, `PremiumBanner.tsx`
- **Purpose:** Audience monetization and retention components promoting newsletter subscription and the _Trendline Plus_ VIP pass.

---

## 4. Admin Portal Components

### 4.1 `DashboardStatCard`

- **Location:** `apps/web/src/components/admin/DashboardStatCard.tsx`
- **Purpose:** High-impact metric card displaying article count, review backlog, and persistent AI micro-budget consumption.
- **Features:** Delta percentage indicator, upward/downward direction color, and accent borders.

### 4.2 `WorkflowStatusBadge`

- **Location:** `apps/web/src/components/admin/WorkflowStatusBadge.tsx`
- **Purpose:** Standardized workflow state chips matching the 10-stage editorial state machine (`DISCOVERED`, `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED`).

### 4.3 `MediaAssetCard`

- **Location:** `apps/web/src/components/admin/MediaAssetCard.tsx`
- **Purpose:** Media library card displaying image thumbnail, dimensions, file size, license type, and visual rights verification badges (`Rights Cleared` / `Unverified`).

### 4.4 `AdminSidebar` & `AdminHeader`

- **Location:** `apps/web/src/components/admin/AdminSidebar.tsx`, `AdminHeader.tsx`
- **Purpose:** Administrative layout scaffold featuring navigation links to Editor, Review Queue, Media Library, AI Budget Monitor, and Settings.
