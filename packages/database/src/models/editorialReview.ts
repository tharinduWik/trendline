import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEditorialReviewChecklist {
  factualAccuracy?: boolean;
  sourceCredibility?: boolean;
  headlineAccuracy?: boolean;
  grammarReadability?: boolean;
  originality?: boolean;
  editorialTone?: boolean;
  sensitiveClaimsConfirmed?: boolean;
  copyrightClearance?: boolean;
  defamationPrivacyChecked?: boolean;
  seoReadiness?: boolean;
  sourcesVerified?: boolean;
  rightsClearedMedia?: boolean;
}

export interface IEditorialReview extends Document {
  articleId: mongoose.Types.ObjectId;
  reviewedVersion: number;
  reviewerId: string;
  decision: 'approved' | 'changes_requested' | 'rejected';
  notes: string;
  checklist: IEditorialReviewChecklist;
  createdAt: Date;
}

const EditorialReviewSchema = new Schema<IEditorialReview>(
  {
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
    reviewedVersion: { type: Number, required: true },
    reviewerId: { type: String, required: true, index: true },
    decision: {
      type: String,
      enum: ['approved', 'changes_requested', 'rejected'],
      required: true,
    },
    notes: { type: String, required: true },
    checklist: {
      factualAccuracy: { type: Boolean, default: false },
      sourceCredibility: { type: Boolean, default: false },
      headlineAccuracy: { type: Boolean, default: false },
      grammarReadability: { type: Boolean, default: false },
      originality: { type: Boolean, default: false },
      editorialTone: { type: Boolean, default: false },
      sensitiveClaimsConfirmed: { type: Boolean, default: false },
      copyrightClearance: { type: Boolean, default: false },
      defamationPrivacyChecked: { type: Boolean, default: false },
      seoReadiness: { type: Boolean, default: false },
      sourcesVerified: { type: Boolean, default: false },
      rightsClearedMedia: { type: Boolean, default: false },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'editorial_reviews',
  },
);

EditorialReviewSchema.index({ articleId: 1, reviewedVersion: -1, createdAt: -1 });

export const EditorialReview: Model<IEditorialReview> =
  mongoose.models.EditorialReview ||
  mongoose.model<IEditorialReview>('EditorialReview', EditorialReviewSchema);
