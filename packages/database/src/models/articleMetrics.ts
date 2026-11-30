import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IArticleMetrics extends Document {
  articleId: mongoose.Types.ObjectId;
  dateKey: string; // YYYY-MM-DD
  bucketDate: Date; // UTC Midnight
  views: number;
  previews: number;
  shares: number;
  bookmarks: number;
}

const ArticleMetricsSchema = new Schema<IArticleMetrics>(
  {
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    bucketDate: { type: Date, required: true },
    views: { type: Number, default: 0 },
    previews: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    bookmarks: { type: Number, default: 0 },
  },
  {
    timestamps: false,
    collection: 'article_metrics',
  },
);

// One document per (articleId, dateKey)
ArticleMetricsSchema.index({ articleId: 1, dateKey: -1 }, { unique: true });
// 365-day TTL index on BSON Date
ArticleMetricsSchema.index({ bucketDate: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

export const ArticleMetrics: Model<IArticleMetrics> =
  mongoose.models.ArticleMetrics ||
  mongoose.model<IArticleMetrics>('ArticleMetrics', ArticleMetricsSchema);
