import { z } from 'zod';

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ResearchSource {
  title: string;
  url: string;
  publisher: string;
  snippet?: string;
}

export interface ResearchResult {
  summary: string;
  confirmedFacts: string[];
  sources: ResearchSource[];
  groundingMetadata?: Record<string, unknown>;
  usage: TokenUsage;
  costMicroUsd: number;
}

export interface ArticleGenerationInput {
  topicId: string;
  title: string;
  category: string;
  sources: ResearchSource[];
  research: ResearchResult;
  suggestedCelebrities?: string[];
  customPrompt?: string;
}

export interface ArticleGenerationOutput {
  headline: string;
  subtitle: string;
  excerpt: string;
  bodyHtml: string;
  suggestedCategory: string;
  suggestedTags: string[];
  relatedCelebrities: string[];
  seoTitle: string;
  seoDescription: string;
  slugSuggestion: string;
  imageSearchSuggestions: string[];
  suggestedImageCaption: string;
  usage: TokenUsage;
  costMicroUsd: number;
  modelId: string;
}

export interface QualityReviewResult {
  score: number; // 0-100
  passed: boolean;
  factualConsistency: string;
  defamationRisk: 'none' | 'low' | 'moderate' | 'high';
  toneAssessment: string;
  warnings: string[];
  actionableCorrections: string[];
  usage: TokenUsage;
  costMicroUsd: number;
}

export interface ProviderHealth {
  available: boolean;
  provider: 'gemini' | 'mock' | 'anthropic';
  modelId: string;
  supportsGrounding: boolean;
  message?: string;
}

export interface IAiProvider {
  readonly name: 'gemini' | 'mock' | 'anthropic';
  getHealth(): Promise<ProviderHealth>;
  conductResearch(
    topic: string,
    existingSources: ResearchSource[],
    allowGrounding?: boolean,
  ): Promise<ResearchResult>;
  generateArticle(input: ArticleGenerationInput): Promise<ArticleGenerationOutput>;
  reviewQuality(
    article: ArticleGenerationOutput,
    research: ResearchResult,
  ): Promise<QualityReviewResult>;
}

// Zod validation schemas for structured output
export const GeneratedArticleSchema = z.object({
  headline: z.string().min(10).max(180),
  subtitle: z.string().min(10).max(250),
  excerpt: z.string().min(30).max(350),
  bodyHtml: z.string().min(200),
  suggestedCategory: z.string().min(2),
  suggestedTags: z.array(z.string()).min(1).max(10),
  relatedCelebrities: z.array(z.string()).default([]),
  seoTitle: z.string().min(10).max(70),
  seoDescription: z.string().min(30).max(160),
  slugSuggestion: z.string().min(5).max(100),
  imageSearchSuggestions: z.array(z.string()).min(3).max(5),
  suggestedImageCaption: z.string().default(''),
});

export const QualityReviewSchema = z.object({
  score: z.number().min(0).max(100),
  passed: z.boolean(),
  factualConsistency: z.string(),
  defamationRisk: z.enum(['none', 'low', 'moderate', 'high']),
  toneAssessment: z.string(),
  warnings: z.array(z.string()).default([]),
  actionableCorrections: z.array(z.string()).default([]),
});

export const ResearchSummarySchema = z.object({
  summary: z.string().min(50),
  confirmedFacts: z.array(z.string()).min(1),
  sources: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      publisher: z.string(),
      snippet: z.string().optional(),
    }),
  ),
});
