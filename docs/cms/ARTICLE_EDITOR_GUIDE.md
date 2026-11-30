# Trendline Article Editor Guide

## 1. Overview & Newsroom Workspace Layout

The Trendline Article Editor (`/admin/articles/[id]/edit`) is a high-performance, three-pane editorial workspace tailored for professional entertainment journalists, breaking news reporters, and staff writers. It combines rich-text composition with real-time editorial metadata, SEO scoring previews, source verification, and automatic version control.

```
+-------------------------------------------------------------------------------------------------------+
|  <- Articles   [Title] [STATUS BADGE] [v4]   [Saving/Saved Indicator]  [Revisions] [Preview] [Save]  |
+---------------------------------------------------------------------------+---------------------------+
|                           MAIN EDITOR CANVAS                              |     EDITORIAL SIDEBAR     |
|                                                                           |                           |
|  [Article Headline Input - Serif Display]                                 |  [Taxonomy & Publishing]  |
|  [Subtitle / Subdeck Input]                                               |   - Category (Select)     |
|  [Excerpt / Lead Summary Textarea]                                        |   - Tags (Input chips)    |
|                                                                           |   - Celebrities (Multi)   |
|  [Tiptap Editor Toolbar: B, I, U, S, H1, H2, H3, Lists, Quote, Code, Link]|   - Premium Paywall (Y/N) |
|  +---------------------------------------------------------------------+  |                           |
|  | Rich-text canvas with word count, character count, and read time.   |  |  [Source Citations]       |
|  | Auto-escaped HTML, validated external links, sanitized nodes.       |  |   - Verified URLs list    |
|  +---------------------------------------------------------------------+  |   - Add Citation Modal    |
|                                                                           |                           |
|                                                                           |  [SEO & SERP Preview]     |
|                                                                           |   - Meta Title (SERP)     |
|                                                                           |   - Meta Description      |
|                                                                           |   - Live Google SERP Card |
+---------------------------------------------------------------------------+---------------------------+
```

---

## 2. Rich-Text Composition (Tiptap Integration)

Trendline utilizes an open-source, headless **Tiptap v2** editor configured with strict security constraints:

### 2.1 Formatting Capabilities

- **Typography & Headings:** Supports standard Paragraphs, Heading 1 (`H1`), Heading 2 (`H2`), and Heading 3 (`H3`).
- **Inline Styling:** Bold (`Cmd/Ctrl + B`), Italic (`Cmd/Ctrl + I`), Underline (`Cmd/Ctrl + U`), and Strikethrough.
- **Lists:** Bulleted Unordered Lists and Numbered Ordered Lists.
- **Structural Elements:** Blockquotes with left-border styling and Horizontal Divider Rules (`---`).
- **Code Blocks:** Monospaced preformatted blocks for embed codes or technical references.
- **Hyperlinks:** Full link modal supporting URLs. All links are strictly validated to require valid `http://` or `https://` protocols. JavaScript schemes (`javascript:`) and data URIs are prohibited.
- **Metrics Bar:** Real-time character count, word count, and estimated reading time calculated using standard editorial metrics (200 words per minute).

---

## 3. Sources & Fact-Checking Management

Accurate source attribution is mandatory for all celebrity journalism on Trendline. The editor includes a dedicated **Sources & Citations** panel:

- **Title / Headline:** The original publication's article headline.
- **Publisher Name:** Name of the publication (e.g., _Associated Press_, _Variety_, _The Hollywood Reporter_, _Billboard_).
- **Source URL:** Fully qualified HTTP/HTTPS link to the primary source material.
- **Editorial Notes:** Private fact-checking observations, corroborating phone numbers, or cross-checks.
- **Verification Status:** Categorized as `unverified`, `verified`, or `disputed`.

---

## 4. Search Engine Optimization (SEO) & SERP Preview

Every article includes integrated SEO metadata controls that directly generate OpenGraph and JSON-LD structured data:

- **Meta Title:** Recommended under 60 characters to prevent SERP truncation. If left blank, the CMS defaults to the main headline with the site brand suffix (`| Trendline`).
- **Meta Description:** Recommended between 120 and 155 characters. Displays a character counter to guide the writer toward optimal search snippets.
- **Canonical URL:** Configurable if syndicating from an original sister outlet.
- **Live Google SERP Card:** Previews exactly how the article's URL, meta title, and description snippet will appear in Google Search results on desktop and mobile viewports.

---

## 5. Concurrency Protection & Autosave Mechanics

### 5.1 Debounced Autosave

- Changes made to the title, subtitle, summary, body, sources, SEO fields, or taxonomies automatically trigger a 3-second debounced autosave timer.
- The top header displays a live indicator:
  - **Saving...** (amber pulsing dot) during active network synchronization.
  - **Saved at HH:MM** (emerald checkmark) when all changes are persisted.
  - **Unsaved changes** (amber dot) when local changes exist pending dispatch.

### 5.2 Optimistic Concurrency Conflict (409) Resolution

When two journalists edit the same story simultaneously:

1. The server detects that the incoming `expectedVersion` does not match the database document's current `version`.
2. The server responds with **HTTP 409 Conflict**.
3. A persistent Crimson warning banner appears across the top of the editor:
   > _"Another editor has modified this article. Please reload the latest revision or review changes."_
4. The writer has two deterministic recovery options:
   - **Reload Latest Version:** Fetches the newest server revision into the editor canvas.
   - **Overwrite Concurrently:** Increments the local version counter and forces a save with the current canvas contents, creating a new revision in the audit trail.
