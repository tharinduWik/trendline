# Trendline Design System Specifications

**Version:** 1.0  
**Phase:** 02 — Premium Branding & Professional Design System  
**Status:** Approved & Implemented  
**Date:** November 2026

---

## 1. Design Tokens Architecture

Trendline uses a centralized token architecture implemented through Tailwind CSS and CSS custom properties (`apps/web/tailwind.config.ts` and `apps/web/src/app/globals.css`).

### 1.1 Spacing Scale (4px Base Grid)

All layout margins, paddings, and component dimensions adhere to a strict $4\text{ px}$ baseline grid:

- `1` ($4\text{ px}$): Micro element spacing (badge padding, icon-text gap).
- `2` ($8\text{ px}$): Compact element spacing (input padding-y, button icon gap).
- `3` ($12\text{ px}$): Standard internal card padding, table row padding.
- `4` ($16\text{ px}$): Card padding, grid gap on mobile.
- `6` ($24\text{ px}$): Desktop grid gutter, section sub-padding.
- `8` ($32\text{ px}$): Standard section vertical separation.
- `12` ($48\text{ px}$): Major editorial section divider.
- `16` ($64\text{ px}$): Hero section breathing room.

### 1.2 Border Radii (Restrained Editorial Authority)

Unlike generic SaaS applications that rely on puffy $16\text{–}24\text{ px}$ corners, Trendline enforces a restrained, print-inspired radius system:

- `sm`: $2\text{ px}$ — Badges, micro-buttons, ad tags.
- `DEFAULT`: $4\text{ px}$ — Article cards, inputs, dropdown menus, dialogs.
- `md`: $6\text{ px}$ — Elevated lead feature cards, modals, search drawer.
- `full`: $9999\text{ px}$ — Avatars, pill badges, circular action buttons.

### 1.3 Box Shadows & Elevation

- `shadow-card`: `0 1px 3px 0 rgba(10, 10, 12, 0.05), 0 1px 2px -1px rgba(10, 10, 12, 0.05)` — Subtle separation on warm paper canvas.
- `shadow-editorial`: `0 4px 6px -1px rgba(10, 10, 12, 0.07), 0 2px 4px -2px rgba(10, 10, 12, 0.05)` — Elevated featured articles on hover.
- `shadow-modal`: `0 20px 25px -5px rgba(10, 10, 12, 0.15), 0 8px 10px -6px rgba(10, 10, 12, 0.1)` — Dialogs, search modals, preview sheets.

---

## 2. Layout Grid & Responsive Architecture

Trendline employs a 12-column responsive grid with standard container constraints:

- **Max Container Width:** $1280\text{ px}$ (`max-w-7xl`).
- **Responsive Breakpoints:**
  - `sm`: $640\text{ px}$ (Large smartphones, landscape).
  - `md`: $768\text{ px}$ (Tablets portrait).
  - `lg`: $1024\text{ px}$ (Tablets landscape, small laptops).
  - `xl`: $1280\text{ px}$ (Standard desktop monitors).
  - `2xl`: $1536\text{ px}$ (High-resolution wide displays).

### 2.1 Editorial Home Layout Composition

1. **Top Breaking Bar:** Full-width ticker ($100\%$ viewport width, max container $1280\text{ px}$).
2. **Editorial Masthead:** Primary brand logo, live date/edition indicator, weather/edition selector, and primary topic navigation.
3. **Top Billboard/Leaderboard Ad Unit:** Centered IAB slot reserved at $728\times 90\text{ px}$ desktop / $320\times 50\text{ px}$ mobile.
4. **Hero Feature Grid:** 12-column grid:
   - 8 columns: Lead featured article with $16:9$ photography, kicker badge, display headline, and author metadata.
   - 4 columns: Two stacked horizontal secondary stories ("Editor's Essential Picks").
5. **Horizontal Trending Velocity Bar:** Real-time trending celebrity tags with momentum indicators.
6. **Triple-Section Content Hub:**
   - 8 columns: Latest News Feed with infinite-ready pagination, category filters, and mid-feed rectangle ad unit.
   - 4 columns: Sticky editorial sidebar containing:
     - 1-to-5 Trending Leaderboard.
     - $300\times 250\text{ px}$ IAB Medium Rectangle ad slot.
     - _Trendline Plus_ VIP subscription acquisition card.
     - Curated Hollywood Insider newsletter signup.
7. **Curated Category Carousels:** Dedicated showcases for _Movies & Television_, _Music & Artists_, and _Fashion & Red Carpet_.
8. **Institutional Footer:** Complete sitemap, editorial board links, masthead disclosure, ad choices, legal policies, and RSS syndication.

---

## 3. Cumulative Layout Shift (CLS) Elimination & Ad Placement

Monetized digital news publications frequently suffer from poor Google Core Web Vitals due to late-loading display advertising and dynamic images causing drastic layout shifts. Trendline eliminates CLS through structural engineering:

### 3.1 IAB Standard Ad Containers (`AdPlaceholder`)

Every ad slot has an explicitly reserved wrapper with CSS `min-height` and container queries:

- **Leaderboard:** `min-h-[90px]`, `w-full max-w-[728px]`.
- **Medium Rectangle:** `min-h-[250px]`, `w-full max-w-[300px]`.
- **Billboard:** `min-h-[250px]`, `w-full max-w-[970px]`.
- **Half Page:** `min-h-[600px]`, `w-full max-w-[300px]`.
- **Mobile Banner:** `min-h-[50px]`, `w-full max-w-[320px]`.

Each ad slot includes a mandatory `ADVERTISEMENT — DEMO PLACEMENT` disclosure with high-contrast text (`#8A909D`), ensuring compliance with Federal Trade Commission (FTC) guidelines and Google AdSense publisher policies.

### 3.2 Responsive Image Fallbacks (`ImageFallback`)

All image containers use fixed CSS aspect ratios (`aspect-video`, `aspect-[4/3]`, `aspect-square`) combined with placeholder skeleton gradients so space is reserved prior to network image arrival.

---

## 4. Accessibility & Inclusive Design (WCAG 2.2 AA)

Trendline adheres strictly to the Web Content Accessibility Guidelines (WCAG) 2.2 Level AA:

1. **Color Contrast:**
   - Text elements exceed the $4.5:1$ threshold for standard text and $3:1$ for large headings.
   - Interactive icons and border outlines maintain at least $3:1$ against their immediate background.
2. **Keyboard Focus & Navigation:**
   - All interactive controls (buttons, links, search toggles, inputs, dialog close buttons) feature high-visibility $2\text{ px}$ focus rings: `focus-visible:ring-2 focus-visible:ring-rose-500`.
   - Modals trap focus using standard React ref lifecycle loops and dismiss immediately on `Escape` keypress.
3. **Screen Reader Optimization:**
   - Ad placements are labeled with `aria-label="Advertisement Placeholder"`.
   - Social icons and bookmark buttons specify explicit `aria-label` text (e.g., `aria-label="Share story via clipboard"`).
   - Dialogs implement `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.
4. **Motion Sensitivity:**
   - Animations (breaking news ticker transitions, spinner rotations) respect `prefers-reduced-motion` media queries.

---

## 5. Dark Mode Architecture

The design system supports full dual-theme rendering (Light "Warm Paper" / Dark "Metropolitan Ink"):

- Implemented via the Tailwind `dark` class strategy.
- Light mode uses `#FBFBF9` warm paper surface to reduce eye strain compared to harsh `#FFFFFF`.
- Dark mode utilizes `#0A0A0C` (deep ink black) rather than washed-out grays, preserving true Hollywood glamour and maintaining high contrast ratios.
- Semantic borders dynamically transition from `#E7E7E2` (light) to `#27272A` (dark).
