# ARTICLE_GENERATION_PIPELINE.md — 4-Stage Article Generation Engine

## 1. Pipeline Overview

Trendline executes a strict 4-stage sequential pipeline per job, managed by `ArticleGenerationService` (`packages/domain/src/ai/articleGenerationService.ts`).

```mermaid
flowchart LR
    A[Discovered Topic] --> B[Stage 1: Grounded Research]
    B --> C[Stage 2: Structured Writing]
    C --> D[Stage 3: Editorial Quality Review]
    D --> E[Stage 4: CMS Draft Persistence]
    E --> F[Human Editorial Desk]
```

## 2. Stage Breakdown

### Stage 1: Grounded Research
- Ingests topic title, category, and existing publisher citations.
- Calls `conductResearch()` with Google Search Grounding enabled.
- Synthesizes 3–5 confirmed facts and verified publisher URLs.
- Flags uncorroborated rumors or contradictory statements.

### Stage 2: Structured Article Composition
- Ingests research output and editorial tone guidelines.
- Produces professional US entertainment journalism:
  - Engaging inverted-pyramid lede paragraph.
  - Subheaders (`<h2>`) breaking narrative into logical sections.
  - Contextual pull quote (`<blockquote>`).
  - SEO headline, slug suggestion, and 30-160 char meta description.
  - Generates 3–5 search suggestions for manual human photo discovery.

### Stage 3: Automated Quality & Standards Review
- Evaluates draft against strict publication criteria:
  - **Factual Consistency Score (0–100):** Every claim must trace to research evidence.
  - **Defamation & Legal Risk (`none` | `low` | `moderate` | `high`):** Scans for unsubstantiated criminal allegations or privacy breaches.
  - **Tone Compliance:** Rejects clickbait sensationalism (`"You Won't Believe..."`) in favor of authoritative trade-press prose.

### Stage 4: CMS Draft Persistence
- Converts output into standard Tiptap JSON document.
- Resolves taxonomy category (e.g. `Celebrity News`, `Movies`, `Television`).
- Creates article with `status: 'DRAFT'`, `creationMethod: 'AI_ASSISTED'`.
- Attaches `imageSearchSuggestions` directly to article document.
- Creates initial `ArticleVersion` (v1) snapshot.
- Emits structured audit log for compliance.
