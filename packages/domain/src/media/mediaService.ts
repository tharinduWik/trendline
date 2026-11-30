import mongoose from 'mongoose';
import { MediaAsset, IMediaAsset, ICropRectangle } from '@trendline/database';
import { Article } from '@trendline/database';
import { ArticleVersion } from '@trendline/database';
import { AuditLog } from '@trendline/database';
import { getServerEnv } from '@trendline/config/server';
import { PERMISSIONS, hasPermission, UserRole } from '@trendline/shared';
import { R2StorageService } from '../storage/r2.js';
import { ImageProcessor, OptimizedImageResult } from './imageProcessor.js';

export interface MediaActor {
  id: string;
  email: string;
  role: UserRole;
}

export interface UploadMediaInput {
  buffer: Buffer;
  originalFilename: string;
  originalMimeType: string;
  altText: string;
  caption?: string;
  photographer?: string;
  copyrightOwner?: string;
  originalSourceUrl?: string;
  sourcePlatform?: string;
  licenseType: string;
  licenseUrl?: string;
  attribution: string;
  usageRestrictions?: string;
  modificationPermissions?: 'allowCropAndResize' | 'noModification';
  celebrityIds?: string[];
  tags?: string[];
}

export interface UpdateMediaMetadataInput {
  altText?: string;
  caption?: string;
  photographer?: string;
  copyrightOwner?: string;
  originalSourceUrl?: string;
  sourcePlatform?: string;
  licenseType?: string;
  licenseUrl?: string;
  attribution?: string;
  usageRestrictions?: string;
  modificationPermissions?: 'allowCropAndResize' | 'noModification';
  celebrityIds?: string[];
  tags?: string[];
}

export class MediaService {
  private r2: R2StorageService;

  constructor(customR2?: R2StorageService) {
    this.r2 = customR2 || new R2StorageService();
  }

  /**
   * Upload and process single optimized image
   */
  public async uploadAndProcess(
    input: UploadMediaInput,
    actor: MediaActor,
  ): Promise<{ asset: IMediaAsset; result: OptimizedImageResult; isDuplicate: boolean }> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_MANAGE)) {
      throw new Error('Unauthorized: Insufficient permissions to manage media assets.');
    }

    const env = getServerEnv();
    const draftBucket = env.R2_PRIVATE_BUCKET || 'media-drafts';

    // 1. Process image through Sharp single-image pipeline
    const result = await ImageProcessor.processSingleImage(input.buffer);

    // 2. Check for duplicate original content via SHA-256
    const existingAsset = await MediaAsset.findOne({ checksum: result.checksum });
    const assetId = new mongoose.Types.ObjectId();

    let draftOriginalKey: string;
    let draftOptimizedKey: string;
    let isDuplicate = false;

    if (existingAsset && existingAsset.r2Keys?.draftOptimizedKey) {
      // Reuse existing verified R2 storage object to save CPU, bandwidth, and storage
      draftOriginalKey =
        existingAsset.r2Keys.draftOriginalKey ||
        `originals/${assetId}/${result.checksum}.${result.originalFormat}`;
      draftOptimizedKey = existingAsset.r2Keys.draftOptimizedKey;
      isDuplicate = true;
    } else {
      // Generate clean, collision-resistant object keys
      draftOriginalKey = `originals/${assetId}/${result.checksum}.${result.originalFormat}`;
      draftOptimizedKey = `optimized/${assetId}.webp`;

      // Upload original buffer to private bucket
      await this.r2.uploadObject({
        bucket: draftBucket,
        key: draftOriginalKey,
        body: input.buffer,
        contentType: input.originalMimeType,
        metadata: {
          assetId: assetId.toString(),
          checksum: result.checksum,
          uploadedBy: actor.id,
        },
      });

      // Upload optimized WebP buffer to private bucket
      await this.r2.uploadObject({
        bucket: draftBucket,
        key: draftOptimizedKey,
        body: result.optimizedBuffer,
        contentType: 'image/webp',
        cacheControl: 'private, no-cache, no-store',
        metadata: {
          assetId: assetId.toString(),
          checksum: result.checksum,
          format: 'webp',
          width: result.width.toString(),
          height: result.height.toString(),
        },
      });
    }

    // 3. Create MediaAsset document in MongoDB
    const asset = await MediaAsset.create({
      _id: assetId,
      checksum: result.checksum,
      originalFilename: input.originalFilename || 'upload.webp',
      assetVersion: 1,
      status: 'draft',
      libraryVisibility: 'private_draft',
      bucket: draftBucket,
      originalSourceUrl: input.originalSourceUrl,
      sourcePlatform: input.sourcePlatform,
      photographer: input.photographer,
      copyrightOwner: input.copyrightOwner,
      licenseType: input.licenseType,
      licenseUrl: input.licenseUrl,
      attribution: input.attribution,
      usageRestrictions: input.usageRestrictions,
      modificationPermissions: input.modificationPermissions || 'allowCropAndResize',
      caption: input.caption,
      altText: input.altText,
      celebrityIds: (input.celebrityIds || [])
        .filter(id => mongoose.Types.ObjectId.isValid(id))
        .map(id => new mongoose.Types.ObjectId(id)),
      tags: (input.tags || []).map(t => t.trim().toLowerCase()),
      rightsVerificationStatus: 'unverified',
      originalDimensions: {
        width: result.originalWidth,
        height: result.originalHeight,
      },
      originalMimeType: input.originalMimeType,
      originalSizeBytes: result.originalSizeBytes,
      optimizedDimensions: {
        width: result.width,
        height: result.height,
      },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: result.sizeBytes,
      aspectRatio: result.aspectRatio,
      focalPoint: { x: 0.5, y: 0.5 },
      blurDataUrl: result.blurDataUrl,
      processingStatus: 'completed',
      r2Keys: {
        draftOriginalKey,
        draftOptimizedKey,
      },
      usageCount: 0,
      uploadedBy: actor.id,
    });

    // 4. Audit Log
    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.upload',
      targetType: 'media_asset',
      targetId: asset._id.toString(),
      outcome: 'success',
      changes: {
        checksum: result.checksum,
        isDuplicate,
        originalSizeBytes: result.originalSizeBytes,
        optimizedSizeBytes: result.sizeBytes,
        compressionRatio: `${result.compressionRatio}%`,
        durationMs: result.durationMs,
      },
    });

    return { asset, result, isDuplicate };
  }

  /**
   * Update metadata on an existing media asset
   */
  public async updateMetadata(
    id: string,
    input: UpdateMediaMetadataInput,
    actor: MediaActor,
  ): Promise<IMediaAsset> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_MANAGE)) {
      throw new Error('Unauthorized to update media metadata.');
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    if (input.altText !== undefined) asset.altText = input.altText.trim();
    if (input.caption !== undefined) asset.caption = input.caption.trim();
    if (input.photographer !== undefined) asset.photographer = input.photographer.trim();
    if (input.copyrightOwner !== undefined) asset.copyrightOwner = input.copyrightOwner.trim();
    if (input.originalSourceUrl !== undefined)
      asset.originalSourceUrl = input.originalSourceUrl.trim();
    if (input.sourcePlatform !== undefined) asset.sourcePlatform = input.sourcePlatform.trim();
    if (input.licenseType !== undefined) asset.licenseType = input.licenseType.trim();
    if (input.licenseUrl !== undefined) asset.licenseUrl = input.licenseUrl.trim();
    if (input.attribution !== undefined) asset.attribution = input.attribution.trim();
    if (input.usageRestrictions !== undefined)
      asset.usageRestrictions = input.usageRestrictions.trim();
    if (input.modificationPermissions !== undefined)
      asset.modificationPermissions = input.modificationPermissions;
    if (input.tags !== undefined) asset.tags = input.tags.map(t => t.trim().toLowerCase());
    if (input.celebrityIds !== undefined) {
      asset.celebrityIds = input.celebrityIds
        .filter(c => mongoose.Types.ObjectId.isValid(c))
        .map(c => new mongoose.Types.ObjectId(c));
    }

    await asset.save();

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.update_metadata',
      targetType: 'media_asset',
      targetId: asset._id.toString(),
      outcome: 'success',
    });

    return asset;
  }

  /**
   * Review rights & licensing (Editor / Admin / Super Admin)
   */
  public async reviewRights(
    id: string,
    decision: 'verified' | 'rejected' | 'expired' | 'revoked' | 'restricted',
    notes: string,
    actor: MediaActor,
    expirationDate?: Date,
  ): Promise<IMediaAsset> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_VERIFY)) {
      throw new Error('Unauthorized: Insufficient permissions to review media rights.');
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    asset.rightsVerificationStatus = decision;
    asset.rightsReviewNotes = notes.trim();
    asset.verifiedBy = actor.id;
    asset.verifiedAt = new Date();
    if (expirationDate) asset.licenseExpirationDate = expirationDate;

    if (decision === 'verified') {
      asset.status = 'approved';
    } else if (decision === 'rejected' || decision === 'revoked' || decision === 'expired') {
      asset.status = 'revoked';
    }

    await asset.save();

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.review_rights',
      targetType: 'media_asset',
      targetId: asset._id.toString(),
      outcome: 'success',
      changes: {
        decision,
        notes,
        status: asset.status,
      },
    });

    return asset;
  }

  /**
   * Update crop rectangles and focal point
   */
  public async updateCropAndFocalPoint(
    id: string,
    focalPoint: { x: number; y: number },
    crops: { '16:9'?: ICropRectangle; '4:3'?: ICropRectangle; '1:1'?: ICropRectangle },
    actor: MediaActor,
  ): Promise<IMediaAsset> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_MANAGE)) {
      throw new Error('Unauthorized to modify media adjustments.');
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    if (asset.modificationPermissions === 'noModification') {
      throw new Error(
        'Licensing restriction: This media asset explicitly prohibits modifications and cropping.',
      );
    }

    asset.focalPoint = {
      x: Math.max(0, Math.min(1, focalPoint.x)),
      y: Math.max(0, Math.min(1, focalPoint.y)),
    };
    asset.crops = crops;

    await asset.save();

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.update_crop',
      targetType: 'media_asset',
      targetId: asset._id.toString(),
      outcome: 'success',
      changes: { focalPoint: asset.focalPoint, crops },
    });

    return asset;
  }

  /**
   * Reference-Aware Safe Deletion
   */
  public async safeDelete(
    id: string,
    actor: MediaActor,
  ): Promise<{ success: boolean; message: string }> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_MANAGE)) {
      throw new Error('Unauthorized to delete media assets.');
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    const mediaObjectId = asset._id;

    // Check active references in articles
    const articleRef = await Article.findOne({
      $or: [{ heroImageId: mediaObjectId }, { inlineMediaIds: mediaObjectId }],
    }).select('title version status slug');

    if (articleRef) {
      throw new Error(
        `Cannot delete media: currently referenced by article "${articleRef.title}" (${articleRef.status}). Remove media reference first.`,
      );
    }

    // Check references in historical revisions
    const versionRef = await ArticleVersion.findOne({
      $or: [{ heroImageId: mediaObjectId }, { inlineMediaIds: mediaObjectId }],
    }).select('title versionNumber');

    if (versionRef) {
      throw new Error(
        `Cannot delete media: permanently referenced by article revision "${versionRef.title}" (v${versionRef.versionNumber}).`,
      );
    }

    // Check if other MediaAssets share this R2 key (deduplication)
    const otherReferencesCount = await MediaAsset.countDocuments({
      _id: { $ne: mediaObjectId },
      checksum: asset.checksum,
    });

    const env = getServerEnv();
    const draftBucket = env.R2_PRIVATE_BUCKET || 'media-drafts';
    const publicBucket = env.R2_PUBLIC_BUCKET || 'media-assets';

    // Only delete physical R2 objects if no other asset points to them
    if (otherReferencesCount === 0) {
      if (asset.r2Keys?.draftOptimizedKey) {
        await this.r2.deleteObject(draftBucket, asset.r2Keys.draftOptimizedKey).catch(() => {});
      }
      if (asset.r2Keys?.draftOriginalKey) {
        await this.r2.deleteObject(draftBucket, asset.r2Keys.draftOriginalKey).catch(() => {});
      }
      if (asset.r2Keys?.publicOptimizedKey) {
        await this.r2.deleteObject(publicBucket, asset.r2Keys.publicOptimizedKey).catch(() => {});
      }
    }

    await MediaAsset.deleteOne({ _id: mediaObjectId });

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.delete',
      targetType: 'media_asset',
      targetId: id,
      outcome: 'success',
      changes: {
        checksum: asset.checksum,
        retainedSharedObjects: otherReferencesCount > 0,
      },
    });

    return {
      success: true,
      message: 'Media asset deleted successfully.',
    };
  }

  /**
   * Emergency Rights Revocation and Takedown
   */
  public async emergencyTakedown(
    id: string,
    reason: string,
    actor: MediaActor,
  ): Promise<{ affectedArticlesCount: number; publicObjectsRemoved: boolean }> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_REVOKE)) {
      throw new Error(
        'Unauthorized: Only administrators can execute an emergency rights takedown.',
      );
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    asset.rightsVerificationStatus = 'revoked';
    asset.status = 'revoked';
    asset.libraryVisibility = 'private_draft';
    asset.rightsReviewNotes = `[EMERGENCY TAKEDOWN] ${reason}`;

    const env = getServerEnv();
    const publicBucket = env.R2_PUBLIC_BUCKET || 'media-assets';
    let publicObjectsRemoved = false;

    // Delete public R2 asset immediately
    if (asset.r2Keys?.publicOptimizedKey) {
      await this.r2.deleteObject(publicBucket, asset.r2Keys.publicOptimizedKey).catch(() => {});
      asset.r2Keys.publicOptimizedKey = undefined;
      asset.publicUrl = undefined;
      publicObjectsRemoved = true;
    }

    await asset.save();

    // Identify affected published articles
    const affectedArticles = await Article.find({
      status: 'PUBLISHED',
      $or: [{ heroImageId: asset._id }, { inlineMediaIds: asset._id }],
    });

    for (const art of affectedArticles) {
      art.editorialWarnings = [
        ...(art.editorialWarnings || []),
        `[URGENT] Associated media ${asset._id} had rights revoked: ${reason}`,
      ];
      await art.save();
    }

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'media.takedown',
      targetType: 'media_asset',
      targetId: id,
      outcome: 'success',
      changes: {
        reason,
        affectedArticlesCount: affectedArticles.length,
        publicObjectsRemoved,
      },
    });

    return {
      affectedArticlesCount: affectedArticles.length,
      publicObjectsRemoved,
    };
  }

  /**
   * Generate short-lived presigned URL for private draft preview
   */
  public async getPresignedPreviewUrl(id: string, actor: MediaActor): Promise<string> {
    if (!hasPermission(actor.role, PERMISSIONS.MEDIA_MANAGE)) {
      throw new Error('Unauthorized: Media draft previews require authentication.');
    }

    const asset = await MediaAsset.findById(id);
    if (!asset) throw new Error('Media asset not found.');

    const env = getServerEnv();
    const draftBucket = env.R2_PRIVATE_BUCKET || 'media-drafts';
    const key = asset.r2Keys?.draftOptimizedKey;

    if (!key) {
      throw new Error('Draft image key not found on media record.');
    }

    // 15-minute expiration
    return this.r2.getPresignedGetUrl(draftBucket, key, 900);
  }

  /**
   * List media assets with search, filters, and pagination
   */
  public async listMedia(params: {
    page?: number;
    limit?: number;
    status?: string;
    rightsVerificationStatus?: string;
    search?: string;
    celebrityId?: string;
    tag?: string;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const query: any = {};
    if (params.status) query.status = params.status;
    if (params.rightsVerificationStatus)
      query.rightsVerificationStatus = params.rightsVerificationStatus;
    if (params.celebrityId && mongoose.Types.ObjectId.isValid(params.celebrityId)) {
      query.celebrityIds = new mongoose.Types.ObjectId(params.celebrityId);
    }
    if (params.tag) query.tags = params.tag.toLowerCase();

    if (params.search) {
      const regex = new RegExp(params.search.trim(), 'i');
      query.$or = [
        { altText: regex },
        { caption: regex },
        { photographer: regex },
        { copyrightOwner: regex },
        { attribution: regex },
        { tags: regex },
      ];
    }

    const [items, total] = await Promise.all([
      MediaAsset.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      MediaAsset.countDocuments(query),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single media asset by ID
   */
  public async getMediaById(id: string) {
    return MediaAsset.findById(id).lean();
  }
}
