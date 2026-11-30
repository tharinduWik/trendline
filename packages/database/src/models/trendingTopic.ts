import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITrendingTopic extends Document {
  title: string;
  clusterKey: string;
  normalizedHash: string;
  sourceType: 'google_trends_us' | 'rss' | 'mock';
  sourceName: string;
  sourceUrl?: string;
  snippet?: string;
  observedSignals: {
    source: string;
    observedAt: Date;
    rssSourceCount: number;
  };
  editorialOpportunityScore: number;
  matchedCelebrityIds: mongoose.Types.ObjectId[];
  status: 'new' | 'draft_created' | 'dismissed';
  isDemo: boolean;
  articleId?: mongoose.Types.ObjectId;
  discoveredAt: Date;
  expiresAt: Date | null;
  createdAt: Date;
}

const TrendingTopicSchema = new Schema<ITrendingTopic>(
  {
    title: { type: String, required: true, trim: true },
    clusterKey: { type: String, required: true, index: true },
    normalizedHash: { type: String, required: true, unique: true, index: true },
    sourceType: {
      type: String,
      enum: ['google_trends_us', 'rss', 'mock'],
      required: true,
      index: true,
    },
    sourceName: { type: String, required: true },
    sourceUrl: { type: String },
    snippet: { type: String },
    observedSignals: {
      source: { type: String, default: 'feed' },
      observedAt: { type: Date, default: Date.now },
      rssSourceCount: { type: Number, default: 1 },
    },
    editorialOpportunityScore: { type: Number, default: 50, index: true },
    matchedCelebrityIds: [{ type: Schema.Types.ObjectId, ref: 'Celebrity' }],
    status: {
      type: String,
      enum: ['new', 'draft_created', 'dismissed'],
      default: 'new',
      index: true,
    },
    isDemo: { type: Boolean, default: false, index: true },
    articleId: { type: Schema.Types.ObjectId, ref: 'Article' },
    discoveredAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'trending_topics',
  },
);

// Indexes: Unique normalized hash, cluster query, and TTL index
TrendingTopicSchema.index({ clusterKey: 1, discoveredAt: -1 });
TrendingTopicSchema.index({ status: 1, editorialOpportunityScore: -1, discoveredAt: -1 });
TrendingTopicSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { expiresAt: { $type: 'date' } } },
);

export const TrendingTopic: Model<ITrendingTopic> =
  mongoose.models.TrendingTopic ||
  mongoose.model<ITrendingTopic>('TrendingTopic', TrendingTopicSchema);
