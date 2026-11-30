import mongoose, { Schema, Model } from 'mongoose';

export interface IApiUsage {
  provider: 'mock' | 'anthropic';
  modelName: string;
  operation: 'research' | 'draft' | 'validate';
  inputTokens: number;
  outputTokens: number;
  webSearchRequests: number;
  estimatedCostMicroUsd: number;
  articleId?: mongoose.Types.ObjectId;
  jobRunId?: string;
  triggeredBy: string;
  createdAt: Date;
}

const ApiUsageSchema = new Schema<IApiUsage>(
  {
    provider: { type: String, enum: ['mock', 'anthropic'], required: true, index: true },
    modelName: { type: String, required: true },
    operation: {
      type: String,
      enum: ['research', 'draft', 'validate'],
      required: true,
      index: true,
    },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    webSearchRequests: { type: Number, default: 0 },
    estimatedCostMicroUsd: { type: Number, default: 0 },
    articleId: { type: Schema.Types.ObjectId, ref: 'Article' },
    jobRunId: { type: String },
    triggeredBy: { type: String, default: 'worker' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'api_usage',
  },
);

// 90-day TTL index on BSON Date
ApiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
ApiUsageSchema.index({ provider: 1, createdAt: -1 });

export const ApiUsage: Model<IApiUsage> =
  mongoose.models.ApiUsage || mongoose.model<IApiUsage>('ApiUsage', ApiUsageSchema);
