import mongoose, { type Document, type Model, Schema } from 'mongoose';

export interface IArticlePresentation extends Document {
  articleId: mongoose.Types.ObjectId;
  homepageVisible: boolean;
  featureRank?: number;
  breakingRank?: number;
  trendingRank?: number;
  relatedArticleIds: mongoose.Types.ObjectId[];
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ArticlePresentationSchema = new Schema<IArticlePresentation>(
  {
    articleId: {
      type: Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
      unique: true,
      index: true,
    },
    homepageVisible: { type: Boolean, default: true, index: true },
    featureRank: { type: Number, min: 1, max: 100 },
    breakingRank: { type: Number, min: 1, max: 100 },
    trendingRank: { type: Number, min: 1, max: 100 },
    relatedArticleIds: [{ type: Schema.Types.ObjectId, ref: 'Article' }],
    updatedBy: { type: String, required: true },
  },
  { timestamps: true, collection: 'article_presentations' },
);

ArticlePresentationSchema.index({ homepageVisible: 1, featureRank: 1 });
ArticlePresentationSchema.index({ breakingRank: 1 });
ArticlePresentationSchema.index({ trendingRank: 1 });

export const ArticlePresentation: Model<IArticlePresentation> =
  mongoose.models.ArticlePresentation ||
  mongoose.model<IArticlePresentation>('ArticlePresentation', ArticlePresentationSchema);
