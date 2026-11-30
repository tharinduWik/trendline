# AI_NEWS_STUDIO_ARCHITECTURE.md — Trendline AI News Studio

## 1. System Overview

The **AI News Studio** (`/admin/ai-studio`) is Trendline's editorial control center for discovering, researching, and generating structured news drafts using Gemini Flash. It is strictly an **assisted** system: AI assists in topic discovery, fact retrieval, and first-draft composition, but never publishes directly or bypasses human editorial review.

```mermaid
sequenceDiagram
    actor Admin as Managing Editor / Admin
    participant Studio as AI Studio UI (/admin/ai-studio)
    participant API as Express API (/api/v1/editorial/ai-studio)
    participant Discovery as NewsDiscoveryService
    participant Engine as ArticleGenerationService
    participant Provider as GeminiAiProvider / Mock
    participant DB as MongoDB (media_db)

    Admin->>Studio: 1. Click "Generate Topics"
    Studio->>API: POST /topics/discover
    API->>Discovery: Fetch RSS, Google Trends, Score & Filter
    Discovery-->>API: Return Ranked Candidates
    API-->>Studio: Display Ranked Topic Cards with Scores
    Admin->>Studio: 2. Select Topics (1-10) & Click "Proceed"
    Studio->>API: POST /batches (topicIds)
    API->>Engine: Create Batch & Job Queues
    Engine->>DB: Save AiGenerationBatch & AiGenerationJob
    API-->>Studio: Return Batch ID (Start Loop)
    loop Bounded Execution Loop (Step-by-Step)
        Studio->>API: POST /batches/:id/process-next
        API->>Engine: Execute Next Step
        Engine->>Provider: 1. Conduct Grounded Research
        Engine->>Provider: 2. Generate Structured Article Draft
        Engine->>Provider: 3. Review Quality & Factuality
        Engine->>DB: Save CMS Article (status: DRAFT, method: AI_ASSISTED)
        Engine-->>API: Job Updated
        API-->>Studio: Return Batch Status & Jobs
    end
    Studio-->>Admin: 3. Display Review Stage with Direct CMS Edit Links
    Admin->>Studio: Click "Edit Draft" -> Opens /admin/articles/:id/edit
```

## 2. 3-Stage Editorial Workflow

### Stage 1: Discover Topics
- Aggregates verified RSS feeds and Google Trends US.
- Calculates editorial opportunity score (0–100) per topic.
- Displays category badges, publisher sources, duplicate warnings, and estimated traffic.
- Allows manual topic entry modal for breaking custom tips.

### Stage 2: Select Topics & Bounded Batch Runner
- Selection bar supports single topic selection, Select All, and Deselect All (up to 10 max).
- Shows live quota policy badge: Free-Tier ($0) protection.
- Bounded client-orchestrated step loop (`/batches/:id/process-next`) prevents serverless timeouts on Vercel and keeps memory bounded.
- Concurrency locked to 1 to preserve rate limits and system stability.

### Stage 3: Review Drafts in CMS
- Displays generated articles with Quality Review Scores (0–100).
- Highlights 3–5 image search suggestions for editors to locate authorized agency photographs.
- One-click deep link to CMS Editor (`/admin/articles/[id]/edit`) for manual fact-checking, human refinement, and legal sign-off.
