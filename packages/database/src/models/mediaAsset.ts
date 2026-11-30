import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICropRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IMediaAsset extends Document {
  checksum: string;
  originalFilename: string;
  assetVersion: number;
  status: 'draft' | 'approved' | 'revoked' | 'archived';
  libraryVisibility: 'private_draft' | 'public_library';
  bucket: 'media-drafts' | 'media-assets';
  originalSourceUrl?: string;
  sourcePlatform?: string;
  photographer?: string;
  copyrightOwner?: string;
  licenseType: string;
  licenseUrl?: string;
  attribution: string;
  usageRestrictions?: string;
  modificationPermissions: 'allowCropAndResize' | 'noModification';
  captureDate?: Date;
  caption?: string;
  altText: string;
  celebrityIds: mongoose.Types.ObjectId[];
  tags: string[];
  rightsVerificationStatus:
    'unverified' | 'verified' | 'rejected' | 'expired' | 'revoked' | 'restricted';
  rightsReviewNotes?: string;
  licenseExpirationDate?: Date;
  verifiedBy?: string;
  verifiedAt?: Date;
  originalDimensions: {
    width: number;
    height: number;
  };
  originalMimeType: string;
  originalSizeBytes: number;
  optimizedDimensions: {
    width: number;
    height: number;
  };
  optimizedMimeType: string;
  optimizedSizeBytes: number;
  aspectRatio: number;
  focalPoint: {
    x: number;
    y: number;
  };
  crops?: {
    '16:9'?: ICropRectangle;
    '4:3'?: ICropRectangle;
    '1:1'?: ICropRectangle;
  };
  blurDataUrl?: string;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  processingError?: string;
  r2Keys: {
    draftOriginalKey?: string;
    draftOptimizedKey?: string;
    publicOptimizedKey?: string;
  };
  publicUrl?: string;
  usageCount: number;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const MediaAssetSchema = new Schema<IMediaAsset>(
  {
    checksum: { type: String, required: true, index: true },
    originalFilename: { type: String, default: 'upload.webp' },
    assetVersion: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'approved', 'revoked', 'archived'],
      default: 'draft',
      index: true,
    },
    libraryVisibility: {
      type: String,
      enum: ['private_draft', 'public_library'],
      default: 'private_draft',
      index: true,
    },
    bucket: {
      type: String,
      enum: ['media-drafts', 'media-assets'],
      default: 'media-drafts',
      required: true,
    },
    originalSourceUrl: { type: String },
    sourcePlatform: { type: String },
    photographer: { type: String },
    copyrightOwner: { type: String },
    licenseType: { type: String, required: true },
    licenseUrl: { type: String },
    attribution: { type: String, required: true },
    usageRestrictions: { type: String },
    modificationPermissions: {
      type: String,
      enum: ['allowCropAndResize', 'noModification'],
      default: 'allowCropAndResize',
    },
    captureDate: { type: Date },
    caption: { type: String },
    altText: { type: String, required: true },
    celebrityIds: [{ type: Schema.Types.ObjectId, ref: 'Celebrity' }],
    tags: [{ type: String }],
    rightsVerificationStatus: {
      type: String,
      enum: ['unverified', 'verified', 'rejected', 'expired', 'revoked', 'restricted'],
      default: 'unverified',
      index: true,
    },
    rightsReviewNotes: { type: String },
    licenseExpirationDate: { type: Date },
    verifiedBy: { type: String },
    verifiedAt: { type: Date },
    originalDimensions: {
      width: { type: Number, required: true },
      height: { type: Number, required: true },
    },
    originalMimeType: { type: String, required: true },
    originalSizeBytes: { type: Number, required: true },
    optimizedDimensions: {
      width: { type: Number, required: true },
      height: { type: Number, required: true },
    },
    optimizedMimeType: { type: String, default: 'image/webp' },
    optimizedSizeBytes: { type: Number, required: true },
    aspectRatio: { type: Number, required: true },
    focalPoint: {
      x: { type: Number, default: 0.5 },
      y: { type: Number, default: 0.5 },
    },
    crops: { type: Schema.Types.Mixed, default: {} },
    blurDataUrl: { type: String },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'completed',
      index: true,
    },
    processingError: { type: String },
    r2Keys: { type: Schema.Types.Mixed, default: {} },
    publicUrl: { type: String },
    usageCount: { type: Number, default: 0, index: true },
    uploadedBy: { type: String, required: true, index: true },
  },
  {
    timestamps: true,
    collection: 'media_assets',
  },
);

MediaAssetSchema.index({
  status: 1,
  libraryVisibility: 1,
  rightsVerificationStatus: 1,
  createdAt: -1,
});

export const MediaAsset: Model<IMediaAsset> =
  mongoose.models.MediaAsset || mongoose.model<IMediaAsset>('MediaAsset', MediaAssetSchema);
