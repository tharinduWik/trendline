import {
  IAiProvider,
  ProviderHealth,
  ResearchResult,
  ResearchSource,
  ArticleGenerationInput,
  ArticleGenerationOutput,
  QualityReviewResult,
} from './types.js';

export class MockAiProvider implements IAiProvider {
  public readonly name = 'mock' as const;

  public async getHealth(): Promise<ProviderHealth> {
    return {
      available: true,
      provider: 'mock',
      modelId: 'mock-gemini-flash',
      supportsGrounding: true,
      message: 'Mock AI provider is operational for local simulation and deterministic tests.',
    };
  }

  public async conductResearch(
    topic: string,
    existingSources: ResearchSource[],
  ): Promise<ResearchResult> {
    const combinedSources: ResearchSource[] =
      existingSources.length > 0
        ? existingSources
        : [
            {
              title: `${topic} - Verified Industry Report`,
              url: 'https://example.com/industry-report',
              publisher: 'Variety / Trade Press',
              snippet: `Confirmed developments regarding ${topic} with studio sources and talent representatives.`,
            },
            {
              title: `${topic} - Official Statement`,
              url: 'https://example.com/official-statement',
              publisher: 'Publicist Wire',
              snippet: 'Official confirmation and release schedule announced.',
            },
          ];

    return {
      summary: `Verified entertainment reporting confirms major developments regarding "${topic}". Primary announcements cite industry partners and representatives with scheduled timelines for upcoming production milestones.`,
      confirmedFacts: [
        `Key principals have confirmed participation in ${topic}.`,
        'Official announcements were verified through entertainment industry trade channels.',
        'Production and release timelines have been established for the current calendar cycle.',
      ],
      sources: combinedSources,
      usage: { promptTokens: 120, completionTokens: 180, totalTokens: 300 },
      costMicroUsd: 0,
    };
  }

  public async generateArticle(
    input: ArticleGenerationInput,
  ): Promise<ArticleGenerationOutput> {
    const cleanSlug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
      .slice(0, 80);

    const headline = input.title.length > 30 ? input.title : `${input.title}: Major Hollywood Development Unveiled`;

    const bodyHtml = `
<p>The entertainment community received significant news today as verified industry sources confirmed major developments surrounding <strong>${input.title}</strong>. The announcement follows weeks of active discussions among creative leads and studio stakeholders.</p>
<h2>Behind the Announcement</h2>
<p>According to official disclosures and reporting verified across trade channels, representatives have coordinated closely with key talent to finalize the production strategy. In statements provided to industry trade outlets, studio representatives underscored that this milestone aligns high-caliber storytelling with evolving theatrical distribution strategies.</p>
<h2>Industry Impact and Next Steps</h2>
<p>With official timelines now established, distribution partners are preparing comprehensive rollout schedules across domestic and international markets. Further details regarding casting, production logistics, and promotional itineraries are slated for release in the coming weeks.</p>
<p>As the entertainment industry continues to navigate rapid transformations in theatrical and streaming paradigms, this latest endeavor illustrates how legacy studios and modern visionaries are uniting to deliver memorable cultural experiences for audiences worldwide.</p>
    `.trim();

    return {
      headline,
      subtitle: `Inside the landmark development shaping the upcoming entertainment calendar.`,
      excerpt: `Industry leaders and representatives have officially confirmed major developments regarding ${input.title}, setting the stage for one of the year's most anticipated announcements.`,
      bodyHtml,
      suggestedCategory: input.category || 'Celebrity News',
      suggestedTags: ['Hollywood', 'Entertainment News', 'Celebrity', 'Breaking'],
      relatedCelebrities: input.suggestedCelebrities || ['Industry Talent'],
      seoTitle: `${headline.slice(0, 55)} | Trendline`,
      seoDescription: `Comprehensive entertainment reporting on ${input.title}. Key facts, confirmed details, and official trade announcements.`.slice(0, 155),
      slugSuggestion: cleanSlug,
      imageSearchSuggestions: [
        `${input.title} red carpet premiere`,
        `${input.title} official press conference`,
        `${input.title} production stills announcement`,
        `${input.title} entertainment awards portrait`,
      ],
      suggestedImageCaption: `Principals and creators gather during the official industry briefing announcing ${input.title}.`,
      usage: { promptTokens: 450, completionTokens: 620, totalTokens: 1070 },
      costMicroUsd: 0,
      modelId: 'mock-gemini-flash',
    };
  }

  public async reviewQuality(
    _article: ArticleGenerationOutput,
    _research: ResearchResult,
  ): Promise<QualityReviewResult> {
    return {
      score: 95,
      passed: true,
      factualConsistency: 'High consistency: All narrative claims map cleanly to established research evidence.',
      defamationRisk: 'none',
      toneAssessment: 'Professional, balanced American entertainment journalism with zero sensationalism or unverified gossip.',
      warnings: [],
      actionableCorrections: [
        'Ensure an authorized press photo is attached before editorial desk submits for final approval.',
      ],
      usage: { promptTokens: 200, completionTokens: 150, totalTokens: 350 },
      costMicroUsd: 0,
    };
  }
}
