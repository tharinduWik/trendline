import mongoose from 'mongoose';
import {
  Article,
  IArticle,
  ArticleVersion,
  MediaAsset,
  PublicationOperation,
  AuditLog,
} from '@trendline/database';
import { getServerEnv } from '@trendline/config/server';
import { PERMISSIONS, hasPermission, UserRole } from '@trendline/shared';
import { R2StorageService } from '../storage/r2.js';

export interface PublishingActor {
  id: string;
  email: string;
  role: UserRole;
}

export interface PublicationReadinessResult {
  eligible: boolean;
  articleId: string;
  version: number;
  passedChecks: string[];
  blockingIssues: string[];
  warnings: string[];
  article?: IArticle;
}

export class PublishingService {
  private r2: R2StorageService;

  constructor(customR2?: R2StorageService) {
    this.r2 = customR2 || new R2StorageService();
  }

  /**
   * Centralized Publication Readiness Validation
   */
  public async validatePublicationEligibility(
    articleId: string,
  ): Promise<PublicationReadinessResult> {
    const passedChecks: string[] = [];
    const blockingIssues: string[] = [];
    const warnings: string[] = [];

    const article = await Article.findById(articleId).populate('heroImageId');
    if (!article) {
      return {
        eligible: false,
        articleId,
        version: 0,
        passedChecks,
        blockingIssues: ['Article not found in database.'],
        warnings,
      };
    }

    // 1. Workflow State Check
    if (article.status !== 'APPROVED') {
      blockingIssues.push(
        `Article status is '${article.status}'. Only articles in 'APPROVED' status can be published.`,
      );
    } else {
      passedChecks.push("Article is in 'APPROVED' editorial workflow state.");
    }

    // 2. Exact Revision Approval Check
    if (article.approvedVersion !== article.version) {
      blockingIssues.push(
        `Version mismatch: Current working revision is v${article.version}, but approved revision is v${article.approvedVersion}. Edits occurred after approval.`,
      );
    } else {
      passedChecks.push(`Approved revision v${article.approvedVersion} matches current version.`);
    }

    // 3. Metadata Completeness
    if (!article.title || article.title.trim().length < 5) {
      blockingIssues.push('Article headline is missing or too short (minimum 5 characters).');
    } else {
      passedChecks.push('Headline meets editorial quality standards.');
    }

    if (!article.summary || article.summary.trim().length < 10) {
      blockingIssues.push(
        'Article excerpt/summary is missing or too short (minimum 10 characters).',
      );
    } else {
      passedChecks.push('Article lead summary is complete.');
    }

    if (!article.bodyHtml && !article.bodyJson) {
      blockingIssues.push('Article body content is empty.');
    } else {
      passedChecks.push('Structured rich-text article body is populated.');
    }

    if (!article.categoryId) {
      blockingIssues.push('Article has no primary category assigned.');
    } else {
      passedChecks.push('Primary taxonomy category is assigned.');
    }

    if (!article.slug) {
      blockingIssues.push('Article URL slug is missing.');
    } else {
      passedChecks.push(`Unique URL slug '/${article.slug}' is assigned.`);
    }

    // 4. Featured Image Validation
    if (!article.heroImageId) {
      blockingIssues.push(
        'Article has no featured cover image assigned. A verified image is required.',
      );
    } else {
      const hero = article.heroImageId as any;
      if (hero.processingStatus !== 'completed') {
        blockingIssues.push(
          `Featured image processing is '${hero.processingStatus}'. Must be successfully completed.`,
        );
      } else {
        passedChecks.push('Featured image is successfully processed.');
      }

      // Rights Check
      if (hero.rightsVerificationStatus !== 'verified') {
        blockingIssues.push(
          `Featured image rights status is '${hero.rightsVerificationStatus}'. Media must have verified legal rights.`,
        );
      } else {
        passedChecks.push('Featured image legal rights have been verified by editorial desk.');
      }

      if (hero.status === 'revoked' || hero.status === 'rejected') {
        blockingIssues.push(
          `Featured image status is '${hero.status}'. Cannot publish with revoked media.`,
        );
      }

      if (hero.licenseExpirationDate && new Date(hero.licenseExpirationDate) < new Date()) {
        blockingIssues.push(
          `Featured image license expired on ${new Date(hero.licenseExpirationDate).toLocaleDateString()}.`,
        );
      }

      if (!hero.altText || hero.altText.trim().length === 0) {
        blockingIssues.push('Featured image is missing mandatory accessibility Alt Text.');
      } else {
        passedChecks.push('Featured image has descriptive Alt Text.');
      }

      if (!hero.attribution || hero.attribution.trim().length === 0) {
        blockingIssues.push(
          'Featured image is missing mandatory photographer / agency attribution.',
        );
      } else {
        passedChecks.push('Featured image attribution is specified.');
      }
    }

    // 5. Inline Media Rights Verification
    if (article.inlineMediaIds && article.inlineMediaIds.length > 0) {
      const inlineAssets = await MediaAsset.find({ _id: { $in: article.inlineMediaIds } });
      for (const asset of inlineAssets) {
        if (asset.rightsVerificationStatus !== 'verified') {
          blockingIssues.push(
            `Inline media ${asset._id} rights status is '${asset.rightsVerificationStatus}'. All inline media must be verified.`,
          );
        }
      }
      if (inlineAssets.length === article.inlineMediaIds.length) {
        passedChecks.push(`All ${inlineAssets.length} inline media assets have verified rights.`);
      }
    }

    // 6. Source Verification Check
    if (article.sources && article.sources.length > 0) {
      passedChecks.push(`${article.sources.length} fact-checking sources are documented.`);
    } else {
      warnings.push('No fact-checking sources are attached to this article.');
    }

    // 7. SEO Readiness
    if (!article.seo?.metaTitle) {
      warnings.push(
        'SEO Meta Title is not set; search engines will fall back to the main headline.',
      );
    }
    if (!article.seo?.metaDescription) {
      warnings.push(
        'SEO Meta Description is not set; search engines will fall back to the excerpt.',
      );
    }

    const eligible = blockingIssues.length === 0;

    return {
      eligible,
      articleId,
      version: article.version,
      passedChecks,
      blockingIssues,
      warnings,
      article,
    };
  }

  /**
   * Safe Publication Promotion (media-drafts -> media-assets) & Immutable Snapshot Commit
   */
  public async publishArticle(
    articleId: string,
    actor: PublishingActor,
    idempotencyKey?: string,
  ): Promise<{ article: IArticle; operation: any }> {
    if (!hasPermission(actor.role, PERMISSIONS.ARTICLE_PUBLISH)) {
      throw new Error('Unauthorized: Insufficient permissions to publish articles.');
    }

    const key = idempotencyKey || `pub_${articleId}_${Date.now()}`;

    // 1. Check existing publication operation
    const existingOp = await PublicationOperation.findOne({ idempotencyKey: key });
    if (existingOp && existingOp.status === 'completed') {
      const art = await Article.findById(articleId);
      return { article: art!, operation: existingOp };
    }

    // 2. Validate Publication Readiness
    const readiness = await this.validatePublicationEligibility(articleId);
    if (!readiness.eligible) {
      throw new Error(
        `Publication blocked by editorial validation: ${readiness.blockingIssues.join('; ')}`,
      );
    }

    const article = readiness.article!;
    const env = getServerEnv();
    const draftBucket = env.R2_PRIVATE_BUCKET || 'media-drafts';
    const publicBucket = env.R2_PUBLIC_BUCKET || 'media-assets';
    const publicBaseUrl = (env.R2_PUBLIC_URL || '').replace(/\/$/, '');

    // 3. Create PublicationOperation record (Durable state for consistency)
    const operation = await PublicationOperation.create({
      articleId: article._id,
      targetVersion: article.version,
      operationType: article.publishedVersion ? 'update_published' : 'publish',
      status: 'in_progress',
      actorId: actor.id,
      idempotencyKey: key,
      stagedAssets: [],
      startedAt: new Date(),
    });

    try {
      // 4. Collect all required media (Featured image + Inline media)
      const mediaIdsToPromote: mongoose.Types.ObjectId[] = [];
      if (article.heroImageId) {
        const heroId =
          typeof article.heroImageId === 'object' && '_id' in article.heroImageId
            ? (article.heroImageId as any)._id
            : article.heroImageId;
        mediaIdsToPromote.push(new mongoose.Types.ObjectId(heroId));
      }
      if (article.inlineMediaIds && article.inlineMediaIds.length > 0) {
        for (const id of article.inlineMediaIds) {
          mediaIdsToPromote.push(new mongoose.Types.ObjectId(id));
        }
      }

      // 5. Promote single optimized image for each media asset from media-drafts to media-assets
      for (const mediaId of mediaIdsToPromote) {
        const asset = await MediaAsset.findById(mediaId);
        if (!asset || !asset.r2Keys?.draftOptimizedKey) continue;

        const sourceKey = asset.r2Keys.draftOptimizedKey;
        // Public key: images/${mediaId}.webp
        const destKey = `images/${mediaId}.webp`;

        // Check if destination object already exists in public bucket
        const alreadyInPublic = await this.r2.objectExists(publicBucket, destKey);
        if (!alreadyInPublic) {
          await this.r2.copyObject(draftBucket, sourceKey, publicBucket, destKey);

          // Verify copy immediately
          const verified = await this.r2.objectExists(publicBucket, destKey);
          if (!verified) {
            throw new Error(
              `Failed to verify promoted public image '${destKey}' in bucket '${publicBucket}'.`,
            );
          }
        }

        const publicUrl = publicBaseUrl ? `${publicBaseUrl}/${destKey}` : destKey;

        // Update MediaAsset record with public bucket, key, and URL
        asset.bucket = 'media-assets';
        asset.r2Keys.publicOptimizedKey = destKey;
        asset.publicUrl = publicUrl;
        asset.libraryVisibility = 'public_library';
        asset.usageCount = (asset.usageCount || 0) + 1;
        await asset.save();

        operation.stagedAssets.push({
          mediaId: asset._id,
          variantName: 'cover',
          sourceBucket: draftBucket,
          sourceKey,
          destBucket: publicBucket,
          destKey,
          status: 'verified',
        });
      }

      // 6. Commit Article Publication State
      article.status = 'PUBLISHED';
      article.publishedVersion = article.version;
      article.publishedAt = article.publishedAt || new Date();
      await article.save();

      // 7. Ensure Immutable Published Version Snapshot (expiresAt = null so it never expires!)
      const draftExpiresAt = null;
      await ArticleVersion.findOneAndUpdate(
        { articleId: article._id, versionNumber: article.version },
        {
          $set: {
            title: article.title,
            subtitle: article.subtitle,
            slug: article.slug,
            summary: article.summary,
            excerpt: article.excerpt,
            bodyJson: article.bodyJson,
            bodyHtml: article.bodyHtml,
            bodyText: article.bodyText,
            categoryId: article.categoryId,
            celebrityIds: article.celebrityIds,
            tags: article.tags,
            heroImageId: article.heroImageId,
            inlineMediaIds: article.inlineMediaIds,
            sources: article.sources,
            seo: article.seo,
            isPremium: article.isPremium,
            isFeatured: article.isFeatured,
            authorId: article.authorId,
            editedBy: actor.id,
            changeType: 'publish',
            changeNote: `Published revision v${article.version}`,
            expiresAt: draftExpiresAt, // Permanently preserved
          },
        },
        { upsert: true, new: true },
      );

      // 8. Complete Operation
      operation.status = 'completed';
      operation.completedAt = new Date();
      await operation.save();

      // 9. Audit Log
      await AuditLog.create({
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'article.publish',
        targetType: 'article',
        targetId: article._id.toString(),
        outcome: 'success',
        changes: {
          version: article.version,
          publishedVersion: article.publishedVersion,
          stagedAssetsCount: operation.stagedAssets.length,
          operationId: operation._id.toString(),
        },
      });

      return { article, operation };
    } catch (err: any) {
      operation.status = 'failed';
      operation.error = err.message || 'Unknown publication failure';
      await operation.save();

      await AuditLog.create({
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'article.publish',
        targetType: 'article',
        targetId: article._id.toString(),
        outcome: 'failure',
        details: err.message,
      });

      throw err;
    }
  }

  /**
   * Unpublish an article (removes from public index, preserves historical snapshots)
   */
  public async unpublishArticle(
    articleId: string,
    reason: string,
    actor: PublishingActor,
  ): Promise<IArticle> {
    if (!hasPermission(actor.role, PERMISSIONS.ARTICLE_UNPUBLISH)) {
      throw new Error('Unauthorized: Insufficient permissions to unpublish articles.');
    }

    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found.');

    if (article.status !== 'PUBLISHED') {
      throw new Error(`Cannot unpublish article with status '${article.status}'.`);
    }

    // Revert status to APPROVED so it is removed from public read queries
    article.status = 'APPROVED';
    await article.save();

    await PublicationOperation.create({
      articleId: article._id,
      targetVersion: article.version,
      operationType: 'unpublish',
      status: 'completed',
      actorId: actor.id,
      idempotencyKey: `unpub_${article._id}_${Date.now()}`,
      error: reason,
      startedAt: new Date(),
      completedAt: new Date(),
    });

    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'article.unpublish',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      changes: {
        reason,
        revertedStatus: 'APPROVED',
      },
    });

    return article;
  }

  /**
   * Get publication operations history
   */
  public async getPublicationHistory(articleId: string) {
    return PublicationOperation.find({ articleId }).sort({ createdAt: -1 }).lean();
  }
}
