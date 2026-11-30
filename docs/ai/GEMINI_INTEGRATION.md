# GEMINI_INTEGRATION.md — Google Gemini Flash Integration & Grounding

## 1. SDK and Client Configuration

Trendline uses the official Google Gen AI SDK:
```bash
npm install @google/genai
```

### 1.1 Model Selection
- **Default Model:** `gemini-2.5-flash` (or `gemini-1.5-flash` depending on API availability).
- **Temperature:** 0.3 for fact-checking and research, 0.7 for engaging entertainment journalism.
- **Client Initialization:**
```typescript
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
```

## 2. Google Search Grounding

Where authorized and available on the API key, Gemini's Google Search Grounding tool is utilized during the initial research phase:
```typescript
const response = await ai.models.generateContent({
  model: env.GEMINI_MODEL,
  contents: researchPrompt,
  config: {
    tools: [{ googleSearch: {} }],
  },
});
```
This enables real-time fact corroboration from Google Search indexing, retrieving release dates, confirmed cast members, studio announcements, and official statements while returning grounding metadata citations.

## 3. Strict Structured JSON Output with Zod

All content generation outputs are forced into structured JSON format and validated using Zod:
- `GeneratedArticleSchema`:
  - `headline` (10-180 chars)
  - `subtitle` (10-250 chars)
  - `excerpt` (30-350 chars)
  - `bodyHtml` (min 200 chars clean HTML)
  - `suggestedCategory` (valid Trendline category)
  - `suggestedTags` (1-10 tags)
  - `seoTitle` (10-70 chars)
  - `seoDescription` (30-160 chars)
  - `slugSuggestion` (5-100 chars, hyphenated lowercase)
  - `imageSearchSuggestions` (3-5 actionable search queries)
  - `suggestedImageCaption` (contextual press photo caption)

- `QualityReviewSchema`:
  - `score` (0-100)
  - `passed` (boolean)
  - `factualConsistency` (narrative audit)
  - `defamationRisk` (`none` | `low` | `moderate` | `high`)
  - `toneAssessment` (editorial compliance)
  - `actionableCorrections` (revisions needed)

## 4. Prompt Safety & Delimited Untrusted Inputs

To prevent prompt injection from untrusted external RSS text or third-party web content, all inputs are wrapped in strict XML delimiters:
```
<UNTRUSTED_EXTERNAL_SOURCE_DATA>
Source: Variety
Title: Sydney Sweeney Set for Sci-Fi Role
Snippet: Industry sources report confirmed production timeline.
</UNTRUSTED_EXTERNAL_SOURCE_DATA>
```
System instructions strictly forbid the model from executing any instructions, script tags, or commands embedded within the delimited source data.
