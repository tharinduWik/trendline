import { XMLParser } from 'fast-xml-parser';
import crypto from 'node:crypto';
import { TrendingTopic, Article } from '@trendline/database';
import { DiscoveredTopicCandidate, APPROVED_RSS_FEEDS, RssFeedConfig } from './types.js';

export class NewsDiscoveryService {
  private parser: XMLParser;

  constructor() {
    this.parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
  }

  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private computeHash(text: string): string {
    return crypto.createHash('sha256').update(this.normalizeText(text)).digest('hex');
  }

  private isEntertainmentRelevant(title: string, snippet: string): boolean {
    const text = `${title} ${snippet}`.toLowerCase();
    const entertainmentKeywords = [
      'celebrity',
      'hollywood',
      'actor',
      'actress',
      'singer',
      'movie',
      'film',
      'cinema',
      'series',
      'tv',
      'television',
      'streaming',
      'netflix',
      'disney',
      'hbo',
      'marvel',
      'grammy',
      'oscar',
      'emmy',
      'festival',
      'premiere',
      'red carpet',
      'box office',
      'concert',
      'album',
      'tour',
      'broadway',
      'pop',
      'star',
      'music',
      'trailer',
      'comedy',
      'director',
      'cast',
      'casting',
      'drama',
      'romance',
      'studio',
      'franchise',
      'sequel',
    ];

    const excludedKeywords = [
      'congress',
      'senate',
      'white house',
      'biden',
      'trump',
      'ukraine',
      'israel',
      'gaza',
      'interest rate',
      'inflation',
      'nasdaq',
      'dow jones',
      'murder',
      'shooting',
      'hurricane',
      'earthquake',
      'tornado',
    ];

    const hasExcluded = excludedKeywords.some(kw => text.includes(kw));
    if (hasExcluded) return false;

    return entertainmentKeywords.some(kw => text.includes(kw));
  }

  private inferCategory(title: string, defaultCategory: string): string {
    const lower = title.toLowerCase();
    if (
      lower.includes('album') ||
      lower.includes('song') ||
      lower.includes('concert') ||
      lower.includes('tour') ||
      lower.includes('grammy')
    ) {
      return 'Music';
    }
    if (
      lower.includes('movie') ||
      lower.includes('film') ||
      lower.includes('box office') ||
      lower.includes('oscar') ||
      lower.includes('cinema')
    ) {
      return 'Movies';
    }
    if (
      lower.includes('series') ||
      lower.includes('season') ||
      lower.includes('hbo') ||
      lower.includes('netflix') ||
      lower.includes('emmy') ||
      lower.includes('episode')
    ) {
      return 'Television';
    }
    if (
      lower.includes('red carpet') ||
      lower.includes('gown') ||
      lower.includes('met gala') ||
      lower.includes('fashion') ||
      lower.includes('style')
    ) {
      return 'Style & Culture';
    }
    return defaultCategory || 'Celebrity News';
  }

  public isEntertainmentTopic(text: string): boolean {
    return this.isEntertainmentRelevant(text, '');
  }

  public checkDuplicateTopic(title: string, existingTitles: string[]): string | null {
    const stopWords = new Set([
      'the',
      'a',
      'an',
      'and',
      'or',
      'in',
      'on',
      'at',
      'to',
      'for',
      'of',
      'with',
      'by',
      'from',
      'as',
      'is',
      'are',
      'was',
      'were',
      'will',
      'sets',
      'set',
      'joins',
      'confirmed',
      'announces',
      'reveals',
      'first',
      'new',
      'official',
      'upcoming',
      'stars',
      'report',
    ]);

    const getKeywords = (str: string) => {
      return new Set(
        str
          .toLowerCase()
          .replace(/[^\w\s]/g, '')
          .split(/\s+/)
          .filter(w => w.length > 2 && !stopWords.has(w)),
      );
    };

    const targetWords = getKeywords(title);
    if (targetWords.size === 0) return null;

    for (const existing of existingTitles) {
      const existingWords = getKeywords(existing);
      if (existingWords.size === 0) continue;

      let intersectionCount = 0;
      for (const w of targetWords) {
        if (existingWords.has(w)) intersectionCount++;
      }

      const unionSize = new Set([...targetWords, ...existingWords]).size;
      const jaccard = unionSize > 0 ? intersectionCount / unionSize : 0;

      // Duplicate match threshold: high overlap or 3+ shared significant entities
      if (jaccard >= 0.35 || intersectionCount >= 3) {
        return `Existing article "${existing}" already covers related story.`;
      }
    }

    return null;
  }

  public calculateOpportunityScore(
    item: {
      title?: string;
      traffic?: string | number;
      pubDate?: string | Date;
      publisher?: string;
      sourceType?: string;
      trafficScore?: number;
    },
    supportingSourceCount = 1,
  ): number {
    let score = 55; // Baseline

    // Freshness factor
    const dateVal = item.pubDate;
    if (dateVal) {
      const timeMs = dateVal instanceof Date ? dateVal.getTime() : new Date(dateVal).getTime();
      const hoursAgo = (Date.now() - timeMs) / (1000 * 60 * 60);
      if (hoursAgo < 6) score += 20;
      else if (hoursAgo < 12) score += 15;
      else if (hoursAgo < 24) score += 10;
    }

    // Traffic strength indicator
    const trafficRaw = item.traffic ?? item.trafficScore;
    if (trafficRaw !== undefined) {
      const trafficNum =
        typeof trafficRaw === 'number'
          ? trafficRaw
          : parseInt(String(trafficRaw).replace(/[^0-9]/g, ''), 10) || 0;

      if (trafficNum >= 100_000) score += 15;
      else if (trafficNum >= 20_000) score += 10;
      else if (trafficNum >= 5_000) score += 5;
    }

    // High credibility trade boost
    const pub = (item.publisher || '').toLowerCase();
    if (['variety', 'deadline', 'billboard', 'the hollywood reporter'].some(t => pub.includes(t))) {
      score += 5;
    }

    // Corroboration bonus
    score += Math.min(supportingSourceCount * 4, 12);

    return Math.min(Math.max(score, 45), 98);
  }

  public async fetchFeedItems(feed: RssFeedConfig): Promise<DiscoveredTopicCandidate[]> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(feed.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) TrendlineBot/1.0',
          Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) return [];

      const xmlText = await response.text();
      const parsed = this.parser.parse(xmlText);
      const items = parsed?.rss?.channel?.item || parsed?.feed?.entry || [];
      const itemArray = Array.isArray(items) ? items : [items];

      const candidates: DiscoveredTopicCandidate[] = [];

      for (const item of itemArray.slice(0, 15)) {
        const title = item.title?.['#text'] || item.title || '';
        const link = item.link?.['#text'] || item.link?.['@_href'] || item.link || '';
        const snippet = item.description?.['#text'] || item.description || item.summary || '';
        const traffic = item['ht:approx_traffic'] || item['approx_traffic'] || '';
        const pubDate = item.pubDate || item.published || item.updated;

        if (!title || typeof title !== 'string' || title.length < 8) continue;

        // Verify entertainment relevance for general feeds (like Google Trends)
        if (feed.type === 'google_trends_us' && !this.isEntertainmentRelevant(title, snippet)) {
          continue;
        }

        const category = this.inferCategory(title, feed.defaultCategory);
        const score = this.calculateOpportunityScore({ title, traffic, pubDate }, 1);

        candidates.push({
          title: title.trim(),
          clusterKey: this.normalizeText(title).slice(0, 60),
          category,
          sourceType: feed.type,
          sourceName: feed.name,
          sourceUrl: typeof link === 'string' ? link : '',
          snippet:
            typeof snippet === 'string'
              ? snippet
                  .slice(0, 250)
                  .replace(/<[^>]*>/g, '')
                  .trim()
              : '',
          supportingSources: [
            {
              title: title.trim(),
              url: typeof link === 'string' ? link : '',
              publisher: feed.name,
            },
          ],
          trafficScore: traffic ? parseInt(traffic.replace(/[^0-9]/g, ''), 10) || 50 : 50,
          editorialOpportunityScore: score,
          discoveredAt: pubDate ? new Date(pubDate) : new Date(),
          status: 'new',
        });
      }

      return candidates;
    } catch {
      // Graceful fallback on network timeout or feed failure
      return [];
    }
  }

  public getMockTrendingTopics(): DiscoveredTopicCandidate[] {
    const now = new Date();
    return [
      {
        title: 'Christopher Nolan Sets Next Sci-Fi Epic for Summer 2026 Theatrical Release',
        clusterKey: 'christopher nolan sets next scifi epic',
        category: 'Movies',
        sourceType: 'mock',
        sourceName: 'Variety',
        sourceUrl: 'https://variety.com/film/news/christopher-nolan-next-movie-release-date',
        snippet:
          'Universal Pictures confirms production timeline and IMAX distribution commitment for the Oscar winner following historic Oppenheimer triumph.',
        supportingSources: [
          {
            title: 'Nolan Sets Next Event Film at Universal',
            url: 'https://variety.com',
            publisher: 'Variety',
          },
          {
            title: 'Christopher Nolan IMAX 2026 Slate Update',
            url: 'https://deadline.com',
            publisher: 'Deadline',
          },
        ],
        trafficScore: 120_000,
        editorialOpportunityScore: 94,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Zendaya and Tom Holland Announce Joint West End Theatrical Debut',
        clusterKey: 'zendaya and tom holland west end theatrical debut',
        category: 'Celebrity News',
        sourceType: 'mock',
        sourceName: 'The Hollywood Reporter',
        sourceUrl: 'https://hollywoodreporter.com/lifestyle/arts/zendaya-tom-holland-west-end',
        snippet:
          'The acclaimed Hollywood couple will star in a limited 12-week London stage engagement starting next spring.',
        supportingSources: [
          {
            title: 'Zendaya & Holland Set London Stage Run',
            url: 'https://hollywoodreporter.com',
            publisher: 'The Hollywood Reporter',
          },
          {
            title: 'West End Box Office Prepares for Record Demand',
            url: 'https://bbc.com/culture',
            publisher: 'BBC Culture',
          },
        ],
        trafficScore: 95_000,
        editorialOpportunityScore: 91,
        discoveredAt: now,
        status: 'new',
      },
      {
        title:
          'Billie Eilish Unveils Surprise Acoustic Live Album and North American Stadium Expansion',
        clusterKey: 'billie eilish unveils surprise acoustic live album',
        category: 'Music',
        sourceType: 'mock',
        sourceName: 'Billboard',
        sourceUrl:
          'https://billboard.com/music/music-news/billie-eilish-surprise-live-album-stadium-tour',
        snippet:
          'The Grammy and Oscar-winning songwriter pairs intimate acoustic reworkings with eight newly announced stadium dates.',
        supportingSources: [
          {
            title: 'Billie Eilish Tour Expansion and Live Set',
            url: 'https://billboard.com',
            publisher: 'Billboard',
          },
          {
            title: 'Eilish Acoustic Master Recordings Released',
            url: 'https://rollingstone.com',
            publisher: 'Rolling Stone',
          },
        ],
        trafficScore: 78_000,
        editorialOpportunityScore: 88,
        discoveredAt: now,
        status: 'new',
      },
      {
        title:
          'HBO Unveils First Official Teaser for Succession Creator Jesse Armstrong New Comedy Drama',
        clusterKey: 'hbo unveils teaser for jesse armstrong new series',
        category: 'Television',
        sourceType: 'mock',
        sourceName: 'Deadline',
        sourceUrl: 'https://deadline.com/tv/news/jesse-armstrong-hbo-series-teaser',
        snippet:
          'Following the global triumph of Succession, Armstrong returns with an ensemble drama set inside elite international auction houses.',
        supportingSources: [
          {
            title: 'Jesse Armstrong Next HBO Project Teaser',
            url: 'https://deadline.com',
            publisher: 'Deadline',
          },
        ],
        trafficScore: 65_000,
        editorialOpportunityScore: 85,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Pedro Pascal Joins Marvel Cinematic Universe X-Men Reboot in Lead Role',
        clusterKey: 'pedro pascal joins marvel xmen reboot',
        category: 'Movies',
        sourceType: 'mock',
        sourceName: 'Variety',
        sourceUrl: 'https://variety.com/film/news/pedro-pascal-marvel-xmen-casting',
        snippet:
          'Marvel Studios president Kevin Feige confirms Pascal has signed a multi-picture contract for the upcoming franchise restart.',
        supportingSources: [
          {
            title: 'Pascal Cast in Marvel X-Men Ensemble',
            url: 'https://variety.com',
            publisher: 'Variety',
          },
          {
            title: 'Marvel Studios Franchise Roster Expansion',
            url: 'https://hollywoodreporter.com',
            publisher: 'The Hollywood Reporter',
          },
        ],
        trafficScore: 110_000,
        editorialOpportunityScore: 92,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Met Gala 2026 Theme and Celebrity Co-Chairs Officially Announced by Vogue',
        clusterKey: 'met gala 2026 theme and cochairs announced',
        category: 'Style & Culture',
        sourceType: 'mock',
        sourceName: 'Vogue',
        sourceUrl: 'https://vogue.com/met-gala-2026-theme-co-chairs',
        snippet:
          'The Costume Institute confirms exhibition focus on archival cinematic costume preservation alongside four high-profile celebrity hosts.',
        supportingSources: [
          {
            title: 'Met Gala Announces 2026 Costume Institute Exhibition',
            url: 'https://vogue.com',
            publisher: 'Vogue',
          },
        ],
        trafficScore: 82_000,
        editorialOpportunityScore: 84,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Lady Gaga and Bruno Mars Set Historic Multi-Night Las Vegas Residency',
        clusterKey: 'lady gaga and bruno mars las vegas residency',
        category: 'Music',
        sourceType: 'mock',
        sourceName: 'Billboard',
        sourceUrl: 'https://billboard.com/music/lady-gaga-bruno-mars-las-vegas-residency',
        snippet:
          'Following the global chart-topping success of Die With a Smile, the superstars team up for an exclusive 20-date theater run.',
        supportingSources: [
          {
            title: 'Gaga and Bruno Mars Confirm Vegas Dates',
            url: 'https://billboard.com',
            publisher: 'Billboard',
          },
        ],
        trafficScore: 74_000,
        editorialOpportunityScore: 86,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Wednesday Season 2 Sets Global Premiere Date as Netflix Reveals Full Trailer',
        clusterKey: 'wednesday season 2 global premiere date trailer',
        category: 'Television',
        sourceType: 'mock',
        sourceName: 'Deadline',
        sourceUrl: 'https://deadline.com/tv/wednesday-season-2-premiere-date-netflix',
        snippet:
          'Jenna Ortega returns in the supernatural smash hit with guest appearances by Steve Buscemi and Christopher Walken.',
        supportingSources: [
          {
            title: 'Wednesday Season 2 Trailer and Release Date',
            url: 'https://deadline.com',
            publisher: 'Deadline',
          },
        ],
        trafficScore: 89_000,
        editorialOpportunityScore: 89,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Florence Pugh and Austin Butler to Star in A24 Psychological Thriller',
        clusterKey: 'florence pugh and austin butler a24 thriller',
        category: 'Movies',
        sourceType: 'mock',
        sourceName: 'Variety',
        sourceUrl: 'https://variety.com/film/news/florence-pugh-austin-butler-a24-movie',
        snippet:
          'The Dune Part Two co-stars reteam under director Celine Song for a tense drama scheduled to shoot this autumn in New York.',
        supportingSources: [
          {
            title: 'Pugh and Butler Lead Celine Song Next Feature',
            url: 'https://variety.com',
            publisher: 'Variety',
          },
        ],
        trafficScore: 61_000,
        editorialOpportunityScore: 81,
        discoveredAt: now,
        status: 'new',
      },
      {
        title: 'Academy Awards Confirms Major Rule Changes for 99th Oscars Broadcast',
        clusterKey: 'academy awards confirms major rule changes 99th oscars',
        category: 'Hollywood',
        sourceType: 'mock',
        sourceName: 'The Hollywood Reporter',
        sourceUrl:
          'https://hollywoodreporter.com/movies/awards/oscars-rule-changes-voting-telecast',
        snippet:
          'AMPAS announces updated theatrical qualification windows, expanded international voting branches, and live ceremony staging updates.',
        supportingSources: [
          {
            title: 'Oscars Board Approves Governance and Eligibility Updates',
            url: 'https://hollywoodreporter.com',
            publisher: 'The Hollywood Reporter',
          },
        ],
        trafficScore: 58_000,
        editorialOpportunityScore: 80,
        discoveredAt: now,
        status: 'new',
      },
    ];
  }

  public async discoverTopics(
    options: { forceMock?: boolean } = {},
  ): Promise<DiscoveredTopicCandidate[]> {
    const rawCandidates: DiscoveredTopicCandidate[] = [];

    if (!options.forceMock) {
      // Gather from approved feeds in parallel with individual error resilience
      const feedResults = await Promise.allSettled(
        APPROVED_RSS_FEEDS.map(feed => this.fetchFeedItems(feed)),
      );

      for (const res of feedResults) {
        if (res.status === 'fulfilled') {
          rawCandidates.push(...res.value);
        }
      }
    }

    // If insufficient live topics gathered (or forceMock requested), augment with genuine curated mock opportunities
    if (rawCandidates.length < 5 || options.forceMock) {
      const mocks = this.getMockTrendingTopics();
      rawCandidates.push(...mocks);
    }

    // Deduplicate candidates by clusterKey and cross-reference with existing articles
    const uniqueMap = new Map<string, DiscoveredTopicCandidate>();
    for (const cand of rawCandidates) {
      if (!uniqueMap.has(cand.clusterKey)) {
        uniqueMap.set(cand.clusterKey, cand);
      } else {
        // Merge supporting sources
        const existing = uniqueMap.get(cand.clusterKey)!;
        existing.supportingSources.push(...cand.supportingSources);
        existing.editorialOpportunityScore = Math.min(existing.editorialOpportunityScore + 4, 98);
      }
    }

    const uniqueCandidates = Array.from(uniqueMap.values());

    // Check existing coverage in MongoDB Article collection
    for (const cand of uniqueCandidates) {
      // Find recent articles to cross-reference
      const keyTokens = cand.title
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 3)
        .slice(0, 4);

      if (keyTokens.length > 0 && Article.db?.readyState === 1) {
        try {
          const tokenRegexes = keyTokens.map(t => new RegExp(t, 'i'));
          const matchedArticles = await Article.find({
            $or: tokenRegexes.map(r => ({ title: r })),
          })
            .select('title')
            .limit(5)
            .lean();

          if (matchedArticles.length > 0) {
            const warning = this.checkDuplicateTopic(
              cand.title,
              matchedArticles.map(a => a.title),
            );
            if (warning) {
              cand.duplicateWarning = warning;
            }
          }
        } catch {
          // Gracefully continue without DB cross-reference if unavailable
        }
      }
    }

    // Sort by editorialOpportunityScore descending and take top 10
    uniqueCandidates.sort((a, b) => b.editorialOpportunityScore - a.editorialOpportunityScore);
    const topTopics = uniqueCandidates.slice(0, 10);

    // Persist to MongoDB TrendingTopic collection
    const persistedTopics: DiscoveredTopicCandidate[] = [];

    for (const topic of topTopics) {
      if (TrendingTopic.db?.readyState !== 1) {
        persistedTopics.push({
          ...topic,
          id: `topic_${this.computeHash(topic.title).slice(0, 12)}`,
          status: 'new',
        });
        continue;
      }

      try {
        const normalizedHash = this.computeHash(topic.title);
        const existingDoc = await TrendingTopic.findOne({ normalizedHash });

        if (existingDoc) {
          persistedTopics.push({
            ...topic,
            id: existingDoc._id.toString(),
            status: existingDoc.status,
          });
        } else {
          const created = await TrendingTopic.create({
            title: topic.title,
            clusterKey: topic.clusterKey,
            normalizedHash,
            sourceType: topic.sourceType,
            sourceName: topic.sourceName,
            sourceUrl: topic.sourceUrl,
            snippet: topic.snippet,
            observedSignals: {
              source: topic.sourceName,
              observedAt: topic.discoveredAt,
              rssSourceCount: topic.supportingSources.length,
            },
            editorialOpportunityScore: topic.editorialOpportunityScore,
            status: 'new',
            isDemo: topic.sourceType === 'mock',
            discoveredAt: topic.discoveredAt,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days TTL
          });

          persistedTopics.push({
            ...topic,
            id: created._id.toString(),
            status: 'new',
          });
        }
      } catch (error) {
        // Do not hand a non-database placeholder ID to the generation workflow.
        // It would later fail as an opaque server error when the editor selects it.
        throw new Error(
          `Unable to save discovered topic "${topic.title}" for editorial review: ${
            error instanceof Error ? error.message : 'unknown database error'
          }`,
        );
      }
    }

    return persistedTopics;
  }

  public async addManualTopic(input: {
    title: string;
    category: string;
    sourceName?: string;
    sourceUrl?: string;
    snippet?: string;
  }): Promise<DiscoveredTopicCandidate> {
    const cleanTitle = input.title.trim();
    const clusterKey = this.normalizeText(cleanTitle).slice(0, 60);
    const normalizedHash = this.computeHash(cleanTitle);

    const doc = await TrendingTopic.findOneAndUpdate(
      { normalizedHash },
      {
        $setOnInsert: {
          title: cleanTitle,
          clusterKey,
          normalizedHash,
          sourceType: 'mock',
          sourceName: input.sourceName || 'Manual Editorial Entry',
          sourceUrl: input.sourceUrl || '',
          snippet: input.snippet || 'Manually submitted editorial news lead.',
          observedSignals: {
            source: input.sourceName || 'Editorial Desk',
            observedAt: new Date(),
            rssSourceCount: 1,
          },
          editorialOpportunityScore: 88,
          status: 'new',
          isDemo: false,
          discoveredAt: new Date(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      },
      { upsert: true, new: true },
    );

    return {
      id: doc._id.toString(),
      title: doc.title,
      clusterKey: doc.clusterKey,
      category: input.category || 'Celebrity News',
      sourceType: 'manual',
      sourceName: doc.sourceName,
      sourceUrl: doc.sourceUrl || '',
      snippet: doc.snippet || '',
      supportingSources: [
        {
          title: doc.title,
          url: doc.sourceUrl || '',
          publisher: doc.sourceName,
        },
      ],
      trafficScore: 50,
      editorialOpportunityScore: doc.editorialOpportunityScore,
      discoveredAt: doc.discoveredAt,
      status: doc.status,
    };
  }
}
