# Trendline Brand Guidelines

**Version:** 1.0  
**Phase:** 02 — Premium Branding & Professional Design System  
**Status:** Approved & Implemented  
**Date:** November 2026

---

## 1. Brand Mission & Story

### 1.1 Brand Identity & Mission

**Trendline** is an authoritative, premium digital entertainment and celebrity news publication designed for the modern American audience.

**Official Tagline:**

> _"Stay Ahead of What's Trending."_

Trendline bridges the gap between fast-moving pop culture velocity and high-integrity editorial journalism. While the digital entertainment landscape is flooded with low-credibility aggregation, clickbait gossip, and AI-fabricated hallucinations, Trendline delivers verified, sophisticated, and deeply researched coverage of Hollywood, music, awards, celebrity fashion, and digital culture.

### 1.2 Target Audience & Geographical Focus

- **Primary Market:** United States.
- **Language & Idioms:** American English (AP Stylebook journalistic standard).
- **Core Demographic:** Culture-conscious readers, entertainment industry professionals, cinephiles, music enthusiasts, and fashion followers seeking timely, credible entertainment analysis.

---

## 2. Branding Directions Evaluation & Selection

During the brand strategy phase, three distinct creative directions were conceptualized and evaluated:

| Criterion            | Direction A: "The Hollywood Ledger"                            | Direction B: "Neon Pulse"                                             | Direction C: "The Modern Metropolitan Chronicle" (Approved)                                                  |
| :------------------- | :------------------------------------------------------------- | :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| **Concept**          | Golden-age Hollywood, vintage trade publication.               | Hyper-modern, EDM/TikTok-inspired digital native.                     | Prestigious modern broadsheet meets high-speed entertainment velocity.                                       |
| **Primary Palette**  | Sepia, brass gold, deep onyx black.                            | Electric magenta, neon cyan, dark slate.                              | Deep ink black (`#0A0A0C`), warm paper (`#FBFBF9`), Hollywood crimson (`#E11D48`), refined gold (`#D97706`). |
| **Typography**       | Bodoni / Didot serif with heavy contrast.                      | Space Grotesk / Syne ultra-geometric sans.                            | Playfair Display (editorial serif) paired with Inter (modern grotesque sans).                                |
| **Tone**             | Retrospective, nostalgic, formal.                              | Viral, irreverent, club-culture, youth-only.                          | Authoritative, dynamic, sophisticated, urgent, culturally relevant.                                          |
| **Monetization Fit** | Harder to integrate modern programmatic ads naturally.         | Too casual for high-CPM premium subscription tiers.                   | **Optimal:** Harmonizes high-CPM AdSense display units and a luxury _Trendline Plus_ subscription tier.      |
| **Verdict**          | _Rejected_ (Too retrospective for breaking viral pop culture). | _Rejected_ (Lacked institutional trust and journalistic credibility). | **SELECTED & APPROVED**                                                                                      |

### Why Direction C Won

Direction C establishes instant institutional authority reminiscent of established institutions (such as _Variety_, _Billboard_, _The Hollywood Reporter_, and _Vogue_) while maintaining the agility, crispness, and responsive performance demanded by fast-breaking digital readers.

---

## 3. Brand Voice & Editorial Tone

Trendline speaks with a confident, polished, and contemporary American media voice:

1. **Authoritative, Not Arrogant:** We state facts, cite credible sources, and verify claims. We avoid unsubstantiated gossip and hearsay.
2. **Engaging & Dynamic:** Headlines are active, compelling, and punchy without relying on cheap clickbait deception or manufactured outrage.
3. **Sophisticated & Culturally Astute:** Our cultural commentary respects the intelligence of our audience and acknowledges the artistry behind modern filmmaking, music, and fashion.
4. **Fast & Urgent:** Breaking news is clearly badged, concisely summarized, and immediately updated as developments occur.
5. **Committed to Attribution:** Every photograph, quote, and wire citation is credited accurately.

---

## 4. Logo System & Brand Assets

The Trendline logo suite consists of vector SVG assets optimized for high-density displays, print scalability, and low-latency digital delivery.

### 4.1 Asset Inventory

- `apps/web/public/brand/logo-light.svg`: Primary horizontal wordmark with monogram emblem for light backgrounds.
- `apps/web/public/brand/logo-dark.svg`: Primary horizontal wordmark with monogram emblem for dark mode and black navigation bars.
- `apps/web/public/brand/symbol.svg`: Standalone geometric monogram emblem featuring the stylized editorial "T" and crimson diagonal velocity chevron on ink-black surface.
- `apps/web/public/brand/symbol-dark.svg`: Standalone monogram emblem with inverted dark borders.
- `apps/web/public/brand/favicon.svg`: Ultra-crisp 32x32 / 48x48 browser tab favicon featuring the crimson velocity chevron.
- `apps/web/public/brand/social-avatar.svg`: 512x512 high-resolution square avatar for social media profiles, OpenGraph representations, and iOS app icons.

### 4.2 Anatomical Details

The logo incorporates two primary elements:

1. **The Velocity Monogram:** A black foundation block housing a crisp white structural "T" column flanked by an upward-angled Hollywood Crimson (`#E11D48`) top chevron. This symbolizes upward trending momentum, journalistic forward momentum, and headline velocity.
2. **The Editorial Wordmark:** The word **Trend** set in heavy, tight-tracking black sans typography, followed immediately by **line** accented in Hollywood Crimson.

### 4.3 Exclusion Zones & Clear Space

- Always maintain clear space around the logo equal to at least half the height of the Velocity Monogram ($0.5H$).
- No typography, borders, ad banners, or UI controls may encroach into this exclusion zone.

### 4.4 Minimum Sizing

- **Full Wordmark:** Minimum display width of $120\text{ px}$ on digital displays ($28\text{ mm}$ in print).
- **Standalone Monogram:** Minimum display width of $24\text{ px}$ on digital displays ($6\text{ mm}$ in print).
- **Favicon:** Rendered cleanly at $16\text{ px}$, $32\text{ px}$, and $48\text{ px}$.

### 4.5 Misuse Rules

- **DO NOT** stretch, condense, skew, or distort the logo proportions.
- **DO NOT** replace the brand fonts with generic system fonts.
- **DO NOT** apply drop shadows, glows, bevels, or gradients to the wordmark.
- **DO NOT** alter the Hollywood Crimson accent color to blue, green, or yellow.
- **DO NOT** place the light logo on low-contrast busy photography without a solid background or gradient overlay.

---

## 5. Color Specifications & Semantic System

The color system is engineered for strict WCAG 2.2 AA accessibility contrast ratios across both light and dark themes.

```
+---------------------------------------------------------------------------------------+
|                                TRENDLINE COLOR SYSTEM                                 |
+---------------------+-------------------+-------------------+-------------------------+
| Token               | HEX               | RGB               | Semantic Role           |
+---------------------+-------------------+-------------------+-------------------------+
| editorial-black     | #0A0A0C           | rgb(10, 10, 12)   | Primary text & masthead |
| editorial-charcoal  | #1E2024           | rgb(30, 32, 36)   | Deep body copy          |
| editorial-secondary | #4B515D           | rgb(75, 81, 93)   | Secondary captions & UI |
| editorial-muted     | #8A909D           | rgb(138, 144, 157)| Metadata & timestamps   |
| surface-base        | #FBFBF9           | rgb(251, 251, 249)| Warm editorial paper    |
| surface-card        | #FFFFFF           | rgb(255, 255, 255)| Elevated story cards    |
| surface-muted       | #F3F3EE           | rgb(243, 243, 238)| Subtle tag backgrounds  |
| brand-crimson       | #E11D48           | rgb(225, 29, 72)  | Breaking news & velocity|
| brand-crimson-dark  | #BE123C           | rgb(190, 18, 60)  | Crimson hover states    |
| brand-gold          | #D97706           | rgb(217, 119, 6)  | Trendline Plus tier     |
| border-card         | #E7E7E2           | rgb(231, 231, 226)| Crisp 1px card borders  |
+---------------------+-------------------+-------------------+-------------------------+
```

### Contrast Ratios (WCAG 2.2 AA Verification)

- **Ink Black on Warm Paper:** $16.4:1$ (Exceeds WCAG AAA requirement of $7:1$).
- **Secondary Gray (`#4B515D`) on Warm Paper:** $6.8:1$ (Exceeds WCAG AA requirement of $4.5:1$).
- **Brand Crimson (`#E11D48`) on Warm Paper:** $4.8:1$ (Exceeds WCAG AA for large text/headlines and UI controls).
- **Pure White on Brand Crimson (`#E11D48`):** $4.52:1$ (Exceeds WCAG AA for badge text).

---

## 6. Typography System

### 6.1 Font Families

1. **Headline & Editorial Serif:** _Playfair Display_ (Google Fonts / Variable, optical sizing for headlines and mastheads).
   - Weights: Bold (700), Extra-Bold (800), Black (900).
2. **Body & User Interface:** _Inter_ (Google Fonts / Variable, optimized for high legibility at micro text sizes and dense UI elements).
   - Weights: Regular (400), Medium (500), Semi-Bold (600), Bold (700).
3. **Metadata & Status Monospace:** _JetBrains Mono_ (Google Fonts / Variable, for timecodes, photo credits, IAB ad dimensions, and workflow badges).
   - Weights: Medium (500), Bold (700).

### 6.2 Typographic Hierarchy Scale

| Role                  | Font Family            | Size (Desktop / Mobile)       | Line Height | Letter Spacing    |
| :-------------------- | :--------------------- | :---------------------------- | :---------- | :---------------- |
| **Hero Display**      | Playfair Display Black | $48\text{ px} / 32\text{ px}$ | $1.1$       | $-0.03\text{em}$  |
| **Section H1**        | Playfair Display Bold  | $32\text{ px} / 26\text{ px}$ | $1.2$       | $-0.02\text{em}$  |
| **Story Card H2**     | Playfair Display Bold  | $22\text{ px} / 18\text{ px}$ | $1.25$      | $-0.015\text{em}$ |
| **Subhead H3**        | Inter Semi-Bold        | $18\text{ px} / 16\text{ px}$ | $1.35$      | $-0.01\text{em}$  |
| **Lead Paragraph**    | Inter Regular          | $18\text{ px} / 16\text{ px}$ | $1.65$      | $0\text{em}$      |
| **Standard Body**     | Inter Regular          | $15\text{ px} / 14\text{ px}$ | $1.6$       | $0\text{em}$      |
| **Captions / Byline** | Inter Medium           | $13\text{ px} / 12\text{ px}$ | $1.4$       | $+0.01\text{em}$  |
| **Badge / Tag**       | Inter Bold (Caps)      | $10\text{ px} / 9\text{ px}$  | $1.0$       | $+0.05\text{em}$  |
| **Meta / Ad Label**   | JetBrains Mono Bold    | $10\text{ px} / 9\text{ px}$  | $1.2$       | $+0.08\text{em}$  |

---

## 7. Imagery & Photography Art Direction

### 7.1 Photography Ethics & Standards

- **Zero AI-Generated Celebrity Photos:** Trendline strictly prohibits using AI models to fabricate celebrity likenesses, paparazzi situations, or fake events.
- **Zero Image Scraping:** Images must never be scraped without explicit licensing or rights verification.
- **Mandatory Attribution:** Every image must carry a visible, clean photo attribution (e.g., `Photo: AP Images`, `Photo: Getty Images`, `Photo: Metropolitan Museum of Art`).
- **Low-CLS Fallback Placeholders:** If an image is loading or unverified, a subtle geometric editorial SVG fallback is rendered at the exact aspect ratio ($16:9$, $4:3$, $1:1$) to guarantee zero layout shift.

### 7.2 Visual Style

- Clean, dynamic, high-contrast editorial photography from recognized award shows, premiere red carpets, concert performances, and high-fashion runways.
- Warm, natural color grading; avoid heavy artificial HDR filters or surreal saturation.
