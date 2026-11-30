import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  ARTICLE_STATUS,
  type ArticleStatus,
  CREATION_METHOD,
  type CreationMethod,
} from '@trendline/shared';

export interface IArticleSource {
  title: string;
  url: string;
  publisher: string;
  publishedAt?: Date;
  accessedAt: Date;
  notes?: string;
  verificationStatus?: 'unverified' | 'verified' | 'flagged';
}

export interface IArticleSEO {
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
}

export interface IArticle extends Document {
  slug: string;
  title: string;
  subtitle?: string;
  summary: string;
  creationMethod: CreationMethod;
  bodyJson?: Record<string, unknown>;
  bodyHtml?: string;
  bodyText?: string;
  excerpt?: string;
  status: ArticleStatus;
  isFeatured: boolean;
  isPremium: boolean;
  readTimeMinutes: number;
  categoryId: mongoose.Types.ObjectId;
  celebrityIds: mongoose.Types.ObjectId[];
  tags: string[];
  heroImageId?: mongoose.Types.ObjectId;
  inlineMediaIds: mongoose.Types.ObjectId[];
  authorId: string; // Better Auth user ID string
  sources: IArticleSource[];
  imageSearchSuggestions?: {
    suggestedSubject?: string;
    eventContext?: string;
    queries?: string[];
    suggestedCaption?: string;
  };
  editorialWarnings: string[];
  aiValidationReport?: {
    passed: boolean;
    warnings: string[];
    checkedAt: Date;
  };
  seo?: IArticleSEO;
  sourceTopicId?: mongoose.Types.ObjectId;
  approvedBy?: string;
  approvedAt?: Date;
  approvedVersion?: number;
  publishedVersion?: number;
  isDemo: boolean;
  scheduledAt?: Date;
  publishedAt?: Date;
  lastCorrectedAt?: Date;
  correctionNote?: string;
  version: number;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ArticleSourceSchema = new Schema<IArticleSource>(
  {
    title: { type: String, required: true },
    url: { type: String, required: true },
    publisher: { type: String, required: true },
    publishedAt: { type: Date },
    accessedAt: { type: Date, default: Date.now },
    notes: { type: String },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'verified', 'flagged'],
      default: 'unverified',
    },
  },
  { _id: false },
);

const ArticleSchema = new Schema<IArticle>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    summary: { type: String, required: true, maxlength: 500 },
    creationMethod: {
      type: String,
      enum: Object.values(CREATION_METHOD),
      default: CREATION_METHOD.MANUAL,
      required: true,
    },
    bodyJson: { type: Schema.Types.Mixed },
    bodyHtml: { type: String },
    bodyText: { type: String },
    excerpt: { type: String },
    status: {
      type: String,
      enum: Object.values(ARTICLE_STATUS),
      default: ARTICLE_STATUS.DRAFT,
      required: true,
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isPremium: { type: Boolean, default: false, index: true },
    readTimeMinutes: { type: Number, default: 3 },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    celebrityIds: [{ type: Schema.Types.ObjectId, ref: 'Celebrity' }],
    tags: [{ type: String, lowercase: true, trim: true }],
    heroImageId: { type: Schema.Types.ObjectId, ref: 'MediaAsset' },
    inlineMediaIds: [{ type: Schema.Types.ObjectId, ref: 'MediaAsset' }],
    authorId: { type: String, required: true, index: true },
    sources: { type: [ArticleSourceSchema], default: [] },
    imageSearchSuggestions: { type: Schema.Types.Mixed },
    editorialWarnings: { type: [String], default: [] },
    aiValidationReport: { type: Schema.Types.Mixed },
    seo: {
      metaTitle: { type: String },
      metaDescription: { type: String },
      canonicalUrl: { type: String },
    },
    sourceTopicId: { type: Schema.Types.ObjectId, ref: 'TrendingTopic' },
    approvedBy: { type: String },
    approvedAt: { type: Date },
    approvedVersion: { type: Number },
    publishedVersion: { type: Number },
    isDemo: { type: Boolean, default: false, index: true },
    scheduledAt: { type: Date, index: true },
    publishedAt: { type: Date, index: true },
    lastCorrectedAt: { type: Date },
    correctionNote: { type: String },
    version: { type: Number, default: 1 },
    viewCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'articles',
  },
);

// Indexes matching approved architecture in DATABASE_DESIGN.md
ArticleSchema.index({ status: 1, publishedAt: -1 });
ArticleSchema.index({ status: 1, scheduledAt: 1 });
ArticleSchema.index({ status: 1, isFeatured: 1, publishedAt: -1 });
ArticleSchema.index({ status: 1, categoryId: 1, publishedAt: -1 });
ArticleSchema.index({ status: 1, celebrityIds: 1, publishedAt: -1 });
ArticleSchema.index(
  { title: 'text', summary: 'text', tags: 'text', bodyText: 'text' },
  { weights: { title: 10, summary: 5, tags: 4, bodyText: 1 } },
);

export const Article: Model<IArticle> =
  mongoose.models.Article || mongoose.model<IArticle>('Article', ArticleSchema);
