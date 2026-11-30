import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IStagedAsset {
  mediaId: mongoose.Types.ObjectId;
  variantName: 'cover' | 'feed' | 'thumbnail';
  sourceBucket: string;
  sourceKey: string;
  destBucket: string;
  destKey: string;
  status: 'pending' | 'copied' | 'verified' | 'failed';
}

export interface IPublicationOperation extends Document {
  articleId: mongoose.Types.ObjectId;
  targetVersion: number;
  operationType: 'publish' | 'update_published' | 'unpublish' | 'takedown';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'rolled_back';
  actorId: string;
  idempotencyKey: string;
  stagedAssets: IStagedAsset[];
  error?: string;
  startedAt: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StagedAssetSchema = new Schema<IStagedAsset>(
  {
    mediaId: { type: Schema.Types.ObjectId, ref: 'MediaAsset', required: true },
    variantName: { type: String, enum: ['cover', 'feed', 'thumbnail'], required: true },
    sourceBucket: { type: String, required: true },
    sourceKey: { type: String, required: true },
    destBucket: { type: String, required: true },
    destKey: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'copied', 'verified', 'failed'],
      default: 'pending',
    },
  },
  { _id: false },
);

const PublicationOperationSchema = new Schema<IPublicationOperation>(
  {
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
    targetVersion: { type: Number, required: true },
    operationType: {
      type: String,
      enum: ['publish', 'update_published', 'unpublish', 'takedown'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed', 'rolled_back'],
      default: 'pending',
      index: true,
    },
    actorId: { type: String, required: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    stagedAssets: [StagedAssetSchema],
    error: { type: String },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'publication_operations',
  },
);

PublicationOperationSchema.index({ articleId: 1, createdAt: -1 });

export const PublicationOperation: Model<IPublicationOperation> =
  mongoose.models.PublicationOperation ||
  mongoose.model<IPublicationOperation>('PublicationOperation', PublicationOperationSchema);
