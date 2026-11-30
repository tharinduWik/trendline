import mongoose, { Schema, Document, Model } from 'mongoose';

export type AiJobStatus =
  | 'queued'
  | 'researching'
  | 'writing'
  | 'quality_review'
  | 'saving_draft'
  | 'completed'
  | 'requires_research'
  | 'rate_limited'
  | 'failed'
  | 'cancelled';

export interface IAiResearchEvidence {
  summary: string;
  confirmedFacts: string[];
  sources: Array<{
    title: string;
    url: string;
    publisher: string;
    snippet?: string;
  }>;
  groundingMetadata?: Record<string, unknown>;
}

export interface IAiQualityReview {
  score: number; // 0 - 100
  passed: boolean;
  factualConsistency: string;
  defamationRisk: 'none' | 'low' | 'moderate' | 'high';
  toneAssessment: string;
  warnings: string[];
  actionableCorrections: string[];
}

export interface IAiGeneratedArticleDraft {
  headline: string;
  subtitle?: string;
  excerpt: string;
  bodyHtml: string;
  suggestedCategory: string;
  suggestedTags: string[];
  relatedCelebrities: string[];
  seoTitle: string;
  seoDescription: string;
  slugSuggestion: string;
  imageSearchSuggestions: string[];
  suggestedImageCaption?: string;
}

export interface IAiGenerationJob extends Document {
  jobId: string;
  batchId: string;
  topicId: mongoose.Types.ObjectId;
  topicTitle: string;
  topicCategory: string;
  supportingSources: Array<{
    title: string;
    url: string;
    publisher: string;
  }>;
  status: AiJobStatus;
  currentStageMessage: string;
  retryCount: number;
  maxRetries: number;
  lockedAt: Date | null;
  lockedBy: string | null;
  articleId?: mongoose.Types.ObjectId;
  researchEvidence?: IAiResearchEvidence;
  generatedContent?: IAiGeneratedArticleDraft;
  qualityReview?: IAiQualityReview;
  provider: 'gemini' | 'mock' | 'anthropic';
  modelId: string;
  tokensUsed: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  costMicroUsd: number;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AiGenerationJobSchema = new Schema<IAiGenerationJob>(
  {
    jobId: { type: String, required: true, unique: true, index: true },
    batchId: { type: String, required: true, index: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'TrendingTopic', required: true, index: true },
    topicTitle: { type: String, required: true },
    topicCategory: { type: String, default: 'Celebrity News' },
    supportingSources: [
      {
        title: { type: String, required: true },
        url: { type: String, required: true },
        publisher: { type: String, required: true },
      },
    ],
    status: {
      type: String,
      enum: [
        'queued',
        'researching',
        'writing',
        'quality_review',
        'saving_draft',
        'completed',
        'requires_research',
        'rate_limited',
        'failed',
        'cancelled',
      ],
      default: 'queued',
      index: true,
    },
    currentStageMessage: { type: String, default: 'Job queued for processing' },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    lockedAt: { type: Date, default: null, index: true },
    lockedBy: { type: String, default: null },
    articleId: { type: Schema.Types.ObjectId, ref: 'Article' },
    researchEvidence: { type: Schema.Types.Mixed },
    generatedContent: { type: Schema.Types.Mixed },
    qualityReview: { type: Schema.Types.Mixed },
    provider: { type: String, enum: ['gemini', 'mock', 'anthropic'], default: 'gemini' },
    modelId: { type: String, default: 'gemini-3.5-flash-lite' },
    tokensUsed: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    costMicroUsd: { type: Number, default: 0 },
    errorMessage: { type: String },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'ai_generation_jobs',
  },
);

AiGenerationJobSchema.index({ batchId: 1, status: 1 });
AiGenerationJobSchema.index({ status: 1, lockedAt: 1 });

export const AiGenerationJob: Model<IAiGenerationJob> =
  mongoose.models.AiGenerationJob ||
  mongoose.model<IAiGenerationJob>('AiGenerationJob', AiGenerationJobSchema);

export interface IAiGenerationBatch extends Document {
  batchId: string;
  createdBy: string; // User ID
  status: 'queued' | 'processing' | 'completed' | 'partially_completed' | 'failed' | 'cancelled';
  totalArticles: number;
  completedCount: number;
  failedCount: number;
  totalCostMicroUsd: number;
  totalTokensUsed: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  provider: 'gemini' | 'mock' | 'anthropic';
  modelId: string;
  jobIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const AiGenerationBatchSchema = new Schema<IAiGenerationBatch>(
  {
    batchId: { type: String, required: true, unique: true, index: true },
    createdBy: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'partially_completed', 'failed', 'cancelled'],
      default: 'queued',
      index: true,
    },
    totalArticles: { type: Number, required: true },
    completedCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    totalCostMicroUsd: { type: Number, default: 0 },
    totalTokensUsed: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    provider: { type: String, enum: ['gemini', 'mock', 'anthropic'], default: 'gemini' },
    modelId: { type: String, default: 'gemini-3.5-flash-lite' },
    jobIds: [{ type: String }],
  },
  {
    timestamps: true,
    collection: 'ai_generation_batches',
  },
);

export const AiGenerationBatch: Model<IAiGenerationBatch> =
  mongoose.models.AiGenerationBatch ||
  mongoose.model<IAiGenerationBatch>('AiGenerationBatch', AiGenerationBatchSchema);
