import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IArticleVersion extends Document {
  articleId: mongoose.Types.ObjectId;
  versionNumber: number;
  title: string;
  subtitle?: string;
  slug: string;
  summary: string;
  excerpt?: string;
  bodyJson?: Record<string, unknown>;
  bodyHtml?: string;
  bodyText?: string;
  categoryId: mongoose.Types.ObjectId;
  celebrityIds: mongoose.Types.ObjectId[];
  tags: string[];
  heroImageId?: mongoose.Types.ObjectId;
  inlineMediaIds: mongoose.Types.ObjectId[];
  sources: Record<string, unknown>[];
  seo?: Record<string, unknown>;
  isPremium: boolean;
  isFeatured: boolean;
  authorId: string;
  editedBy: string;
  changeType: 'save' | 'submit' | 'approve' | 'publish' | 'correction' | 'restore';
  changeNote?: string;
  expiresAt: Date | null; // BSON Date | null (null for published/approved revisions so they never expire)
  createdAt: Date;
}

const ArticleVersionSchema = new Schema<IArticleVersion>(
  {
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
    versionNumber: { type: Number, required: true },
    title: { type: String, required: true },
    subtitle: { type: String },
    slug: { type: String, required: true },
    summary: { type: String, required: true },
    excerpt: { type: String },
    bodyJson: { type: Schema.Types.Mixed },
    bodyHtml: { type: String },
    bodyText: { type: String },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    celebrityIds: [{ type: Schema.Types.ObjectId, ref: 'Celebrity' }],
    tags: [{ type: String }],
    heroImageId: { type: Schema.Types.ObjectId, ref: 'MediaAsset' },
    inlineMediaIds: [{ type: Schema.Types.ObjectId, ref: 'MediaAsset' }],
    sources: [Schema.Types.Mixed],
    seo: { type: Schema.Types.Mixed },
    isPremium: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    authorId: { type: String, required: true },
    editedBy: { type: String, required: true },
    changeType: {
      type: String,
      enum: ['save', 'submit', 'approve', 'publish', 'correction', 'restore'],
      required: true,
    },
    changeNote: { type: String },
    expiresAt: { type: Date, default: null }, // Null for published revisions
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'article_versions',
  },
);

// Indexes: Version uniqueness per article and sparse TTL for draft revisions
ArticleVersionSchema.index({ articleId: 1, versionNumber: -1 }, { unique: true });
ArticleVersionSchema.index({ categoryId: 1, createdAt: -1 });
ArticleVersionSchema.index({ celebrityIds: 1, createdAt: -1 });
ArticleVersionSchema.index({ tags: 1, createdAt: -1 });
ArticleVersionSchema.index({ authorId: 1, createdAt: -1 });
ArticleVersionSchema.index(
  { title: 'text', summary: 'text', tags: 'text', bodyText: 'text' },
  { weights: { title: 10, summary: 6, tags: 4, bodyText: 1 }, name: 'published_snapshot_search' },
);
ArticleVersionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { expiresAt: { $type: 'date' } } },
);

export const ArticleVersion: Model<IArticleVersion> =
  mongoose.models.ArticleVersion ||
  mongoose.model<IArticleVersion>('ArticleVersion', ArticleVersionSchema);
