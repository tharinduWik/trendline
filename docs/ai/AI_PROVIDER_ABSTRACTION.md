# AI_PROVIDER_ABSTRACTION.md — Provider Neutral AI Architecture

## 1. Architectural Motivation

Trendline's CMS, database models, and editorial workflows never couple directly to Google Gemini or Anthropic Claude SDKs. All AI interactions occur via the polymorphic interface `IAiProvider`, defined in `packages/domain/src/ai/types.ts`.

This design pattern guarantees:
1. **Zero CMS Refactoring on Provider Switch:** The editorial UI, database schemas, and background job runners interact exclusively with normalized domain types (`ResearchResult`, `ArticleGenerationOutput`, `QualityReviewResult`).
2. **Deterministic Offline Testing:** `MockAiProvider` enables unit, integration, and E2E testing without incurring API token costs, latency, or network flakiness.
3. **Future Claude Transition:** A Claude provider implementing `IAiProvider` can be substituted by changing a single configuration key (`AI_PROVIDER=anthropic`) without modifying any route or component.

## 2. The `IAiProvider` Contract

```typescript
export interface IAiProvider {
  readonly name: 'gemini' | 'mock' | 'anthropic';
  
  getHealth(): Promise<ProviderHealth>;
  
  conductResearch(
    topic: string,
    existingSources: ResearchSource[],
    allowGrounding?: boolean,
  ): Promise<ResearchResult>;
  
  generateArticle(
    input: ArticleGenerationInput
  ): Promise<ArticleGenerationOutput>;
  
  reviewQuality(
    article: ArticleGenerationOutput,
    research: ResearchResult,
  ): Promise<QualityReviewResult>;
}
```

## 3. Factory & Dynamic Resolution

Providers are resolved dynamically via `getAiProvider()`:
- If `AI_PROVIDER === 'gemini'` and `GEMINI_API_KEY` is configured $\to$ `GeminiAiProvider`.
- If `AI_PROVIDER === 'mock'` or `GEMINI_API_KEY` is missing $\to$ `MockAiProvider` (with explicit health warning).
- If `AI_PROVIDER === 'anthropic'` $\to$ Future Claude provider.
