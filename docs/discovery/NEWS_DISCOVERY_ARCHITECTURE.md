# NEWS_DISCOVERY_ARCHITECTURE.md — Trendline Real-Time Entertainment News Discovery

## 1. Overview and Core Purpose

Trendline's News Discovery subsystem discovers genuine, real-time US entertainment and celebrity news opportunities to feed the manual AI Studio. It continuously evaluates trending search interest, verified trade publications, and editorial opportunities while enforcing strict rules against fabricated topics, political controversies, violent news, and duplicate coverage.

```mermaid
flowchart TD
    A[Google Trends US RSS] --> D[XML Normalization & Ingestion]
    B[Trade RSS Feeds: Variety, Deadline, Billboard, THR, People, EW] --> D
    C[Manual Editorial Entry] --> E[Taxonomy & Entity Extraction]
    D --> F[Content & Keyword Filtering]
    F -->|Blocked: Politics, Crime, Sensationalism| X[Discarded]
    F -->|Passed: Entertainment Relevant| E
    E --> G[Editorial Opportunity Scoring Engine 0-100]
    G --> H[Duplicate & Coverage Suppression Check]
    H --> I[MongoDB: TrendingTopic Collection]
    I --> J[AI Studio UI: Ranked Candidate Topics]
```

## 2. Ingestion Sources & Specifications

### 2.1 Approved External Feeds
1. **Google Trends US Daily Trends RSS:** `https://trends.google.com/trending/rss?geo=US`
   - Real-time search query velocity (`ht:approx_traffic`).
   - Grounded news headline corroboration.
2. **Variety — Breaking & Film:** `https://variety.com/feed/`
3. **The Hollywood Reporter:** `https://www.hollywoodreporter.com/feed/`
4. **Deadline Hollywood:** `https://deadline.com/feed/`
5. **Billboard News:** `https://www.billboard.com/feed/`
6. **People — Movies & TV:** `https://people.com/tag/movies/feed/`
7. **Entertainment Weekly:** `https://ew.com/feed/`

### 2.2 Offline Simulation & Resilience
When external networks are unreachable or offline during testing, the discovery engine provides deterministic offline trade simulation via `getMockTrendingTopics()`, ensuring continuous development, test reproducibility, and CI/CD resilience without flakiness.

## 3. Filtering & Editorial Opportunity Scoring

### 3.1 Content Filtering Rules
Every incoming candidate must pass keyword-based relevance and exclusion checks:
- **Included Entertainment Keywords:** `celebrity`, `hollywood`, `actor`, `actress`, `singer`, `movie`, `film`, `cinema`, `series`, `tv`, `streaming`, `netflix`, `disney`, `hbo`, `marvel`, `grammy`, `oscar`, `emmy`, `festival`, `premiere`, `red carpet`, `box office`, `concert`, `album`, `tour`, `broadway`.
- **Excluded Keywords (Strict Disqualification):** `senate`, `congress`, `white house`, `biden`, `trump`, `ukraine`, `israel`, `gaza`, `inflation`, `interest rate`, `nasdaq`, `dow jones`, `murder`, `shooting`, `hurricane`, `earthquake`.

### 3.2 Opportunity Scoring Algorithm (0–100)
Calculated from three primary metrics:
1. **Freshness Velocity ($S_{\text{freshness}}$):**
   - $< 6$ hours old: $+20$ points
   - $< 12$ hours old: $+15$ points
   - $< 24$ hours old: $+10$ points
2. **Search Traffic Strength ($S_{\text{traffic}}$):**
   - $\ge 100,000$ searches: $+15$ points
   - $\ge 20,000$ searches: $+10$ points
   - $\ge 5,000$ searches: $+5$ points
3. **Cross-Source Corroboration ($S_{\text{corroboration}}$):**
   - $+4$ points per supporting publisher citation (max $+12$).
- **Baseline:** $55$ points, clamped strictly between $[45, 98]$.

## 4. Duplicate Suppression & Existing Story Cross-Referencing

Before ranking topics:
1. **Cluster Key Normalization:** Strips punctuation and stop-words to detect identical stories syndicated across multiple outlets.
2. **CMS Cross-Referencing:** Scans MongoDB's `Article` collection for existing published or in-review stories covering the same talent or headline. If an article exists, a visible amber `duplicateWarning` banner is attached: `"Existing article [Title] already covers related story."`
3. **TTL Clean-Up:** Trending topics are indexed with a 7-day MongoDB TTL expiry (`expiresAt`), preventing stale news clutter.
