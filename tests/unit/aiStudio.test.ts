import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import {
  NewsDiscoveryService,
  MockAiProvider,
  AiBudgetService,
  GeneratedArticleSchema,
  QualityReviewSchema,
  ResearchSummarySchema,
} from '@trendline/domain';
import { AiBudget } from '@trendline/database';
import { connectTestDb, disconnectTestDb } from '../testDbHelper.js';

describe('Phase 07: AI Studio & News Discovery Unit Tests', () => {
  beforeAll(async () => {
    const connected = await connectTestDb();
    if (!connected) {
      vi.spyOn(AiBudget, 'findOne').mockResolvedValue(null as any);
    }
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('MockAiProvider', () => {
    const provider = new MockAiProvider();

    it('returns valid provider health', async () => {
      const health = await provider.getHealth();
      expect(health.available).toBe(true);
      expect(health.provider).toBe('mock');
      expect(health.modelId).toBe('mock-gemini-flash');
      expect(health.supportsGrounding).toBe(true);
    });

    it('performs topic research and returns valid research result', async () => {
      const research = await provider.conductResearch(
        'Sydney Sweeney Cast in Major Upcoming 2027 Sci-Fi Franchise',
        [
          {
            title: 'Variety Exclusive',
            url: 'https://variety.com/example',
            publisher: 'Variety',
            snippet: 'Sydney Sweeney signs first-look studio deal.',
          },
        ],
      );

      expect(research.summary.length).toBeGreaterThan(50);
      expect(research.confirmedFacts.length).toBeGreaterThanOrEqual(1);
      expect(research.sources.length).toBeGreaterThanOrEqual(1);

      // Validate against Zod schema
      const parsed = ResearchSummarySchema.safeParse(research);
      expect(parsed.success).toBe(true);
    });

    it('generates a structured article meeting all schema constraints', async () => {
      const research = await provider.conductResearch(
        'Pedro Pascal In Final Talks for Groundbreaking Thriller',
        [],
      );

      const output = await provider.generateArticle({
        topicId: 'topic_unit_test_01',
        title: 'Pedro Pascal In Final Talks for Groundbreaking Thriller',
        category: 'Movies',
        sources: research.sources,
        research,
      });

      expect(output.headline).toBeDefined();
      expect(output.slugSuggestion).toBeDefined();
      expect(output.excerpt).toBeDefined();
      expect(output.bodyHtml.length).toBeGreaterThan(200);
      expect(output.imageSearchSuggestions.length).toBeGreaterThanOrEqual(3);
      expect(output.imageSearchSuggestions.length).toBeLessThanOrEqual(5);
      expect(output.usage.totalTokens).toBeGreaterThan(0);

      // Validate against Zod schema
      const parsed = GeneratedArticleSchema.safeParse(output);
      expect(parsed.success).toBe(true);
    });

    it('reviews generated article and enforces quality checks', async () => {
      const research = await provider.conductResearch('Pedro Pascal Thriller', []);
      const output = await provider.generateArticle({
        topicId: 'topic_unit_test_02',
        title: 'Pedro Pascal In Final Talks for Groundbreaking Thriller',
        category: 'Movies',
        sources: research.sources,
        research,
      });

      const review = await provider.reviewQuality(output, research);

      expect(review.passed).toBe(true);
      expect(review.score).toBeGreaterThanOrEqual(80);
      expect(review.defamationRisk).toBe('none');

      const parsed = QualityReviewSchema.safeParse(review);
      expect(parsed.success).toBe(true);
    });
  });

  describe('NewsDiscoveryService', () => {
    const discovery = new NewsDiscoveryService();

    it('discovers trending topics in mock mode with complete candidate metadata', async () => {
      const topics = await discovery.discoverTopics({ forceMock: true });

      expect(topics.length).toBeGreaterThanOrEqual(5);
      const topTopic = topics[0];
      expect(topTopic.title).toBeDefined();
      expect(topTopic.category).toBeDefined();
      expect(topTopic.sourceUrl).toBeDefined();
      expect(topTopic.editorialOpportunityScore).toBeGreaterThanOrEqual(50);
      expect(topTopic.editorialOpportunityScore).toBeLessThanOrEqual(100);
      expect(topTopic.trafficScore).toBeGreaterThan(0);
      expect(topTopic.supportingSources).toBeDefined();
    });

    it('ranks discovered candidates in descending order of editorial opportunity score', async () => {
      const topics = await discovery.discoverTopics({ forceMock: true });

      for (let i = 0; i < topics.length - 1; i++) {
        expect(topics[i].editorialOpportunityScore).toBeGreaterThanOrEqual(
          topics[i + 1].editorialOpportunityScore,
        );
      }
    });

    it('assigns valid entertainment categories across discovered topics', async () => {
      const topics = await discovery.discoverTopics({ forceMock: true });
      const validCategories = new Set([
        'Celebrity News',
        'Movies',
        'Television',
        'Music',
        'Style & Culture',
        'Hollywood',
      ]);

      for (const topic of topics) {
        expect(validCategories.has(topic.category)).toBe(true);
      }
    });
  });

  describe('AiBudgetService', () => {
    const budgetService = new AiBudgetService();

    it('retrieves persistent budget tracking status from MongoDB', async () => {
      const status = await budgetService.getBudgetStatus();

      expect(status.periodDaily).toBeDefined();
      expect(status.periodMonthly).toBeDefined();
      expect(typeof status.dailySpentMicroUsd).toBe('number');
      expect(typeof status.dailyReservedMicroUsd).toBe('number');
      expect(typeof status.allowPaidRequests).toBe('boolean');
      expect(typeof status.canProceed).toBe('boolean');
    });

    it('enforces free-tier safe mode by default with 0 paid budget', async () => {
      const status = await budgetService.getBudgetStatus();
      // By default in test/dev, allowPaidRequests is false
      expect(status.allowPaidRequests).toBe(false);
      expect(status.dailyLimitMicroUsd).toBe(0);
      expect(status.monthlyLimitMicroUsd).toBe(0);
    });
  });

  describe('Phase 08 Optimization: Editorial Discovery & Topic Analysis', () => {
    const discovery = new NewsDiscoveryService();

    it('filters out non-entertainment political and financial topics', () => {
      expect(discovery.isEntertainmentTopic('Senate passes bipartisan infrastructure funding bill')).toBe(false);
      expect(discovery.isEntertainmentTopic('Dow Jones drops 400 points as inflation metrics rise')).toBe(false);
      expect(discovery.isEntertainmentTopic('NFL Week 12 injury report and playoff odds')).toBe(false);
    });

    it('identifies genuine entertainment and celebrity topics', () => {
      expect(discovery.isEntertainmentTopic('Sydney Sweeney and Glen Powell tease new romantic comedy project')).toBe(true);
      expect(discovery.isEntertainmentTopic('Christopher Nolan sets next IMAX feature film at Universal Pictures')).toBe(true);
      expect(discovery.isEntertainmentTopic('Grammy nominations 2026 announced: Beyonce and Taylor Swift lead')).toBe(true);
      expect(discovery.isEntertainmentTopic('HBO releases teaser trailer for Euphoria Season 3')).toBe(true);
    });

    it('detects duplicate topics using keyword overlap and entity matching', () => {
      const existing = [
        'Zendaya and Tom Holland Announce Historic Film Collaboration',
        'Pedro Pascal In Final Talks for Groundbreaking Thriller',
      ];

      const duplicate = discovery.checkDuplicateTopic(
        'Tom Holland and Zendaya Announce Major Film Project',
        existing,
      );
      expect(duplicate).toBeTruthy();

      const unique = discovery.checkDuplicateTopic(
        'Martin Scorsese to Direct New Historical Epic Starring Leonardo DiCaprio',
        existing,
      );
      expect(unique).toBeNull();
    });

    it('calculates editorial opportunity score favoring top trade sources and fresh velocity', () => {
      const varietyScore = discovery.calculateOpportunityScore({
        title: 'Breaking Casting News',
        publisher: 'Variety',
        traffic: '250K+ searches',
        pubDate: new Date(Date.now() - 2 * 3600 * 1000),
      });

      const blogScore = discovery.calculateOpportunityScore({
        title: 'Rumor Roundup',
        publisher: 'Unknown Fan Blog',
        traffic: '10K+ searches',
        pubDate: new Date(Date.now() - 24 * 3600 * 1000),
      });

      expect(varietyScore).toBeGreaterThan(blogScore);
      expect(varietyScore).toBeGreaterThanOrEqual(70);
    });
  });
});
