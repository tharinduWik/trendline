import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Article, ArticleVersion, MediaAsset, Category } from '@trendline/database';
import { MediaService } from '@trendline/domain';
import { USER_ROLE } from '@trendline/shared';
import { connectTestDb, disconnectTestDb, isTestDbAvailable } from '../testDbHelper.js';

async function getOrCreateCategory(name: string, slug: string) {
  const existing = await Category.findOne({ slug });
  if (existing) return existing;
  return Category.create({ name, slug, description: `${name} category` });
}

describe('Media Lifecycle & Reference-Aware Deletion', () => {
  let mediaService: MediaService;
  const testAuthorId = 'user_media_lifecycle';
  const movieSlug = 'movies-media-lifecycle';
  const musicSlug = 'music-media-lifecycle';

  beforeAll(async () => {
    await connectTestDb();
    mediaService = new MediaService();
  });

  afterAll(async () => {
    if (isTestDbAvailable()) {
      await ArticleVersion.deleteMany({ authorId: testAuthorId });
      await Article.deleteMany({ authorId: testAuthorId });
      await MediaAsset.deleteMany({ uploadedBy: testAuthorId });
      await Category.deleteMany({ slug: { $in: [movieSlug, musicSlug] } });
    }
    await disconnectTestDb();
  });

  it('should block deletion of media referenced as heroImageId in an active article', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'costume-drama-production-update' });
    const category = await getOrCreateCategory('Movies', movieSlug);
    const media = await MediaAsset.create({
      checksum: '7777888899990000111122223333444455556666777788889999000011112222',
      altText: 'Lead Actress in Costume',
      attribution: 'Production Stills',
      licenseType: 'editorial-use-only',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 200000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 70000,
      aspectRatio: 1.5,
      uploadedBy: testAuthorId,
    });

    await Article.create({
      title: 'Costume Drama Production Update',
      slug: 'costume-drama-production-update',
      summary: 'Cast and crew celebrate wrap in historic location.',
      categoryId: category._id,
      heroImageId: media._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
    });

    await expect(
      mediaService.safeDelete(media._id.toString(), {
        id: 'admin_1',
        email: 'admin@trendline.news',
        role: USER_ROLE.ADMIN,
      }),
    ).rejects.toThrow(/Cannot delete media: currently referenced by article/);
  });

  it('should block deletion of media referenced in historical article revisions', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'stadium-tour-dates-added' });
    const category = await getOrCreateCategory('Music', musicSlug);
    const media = await MediaAsset.create({
      checksum: '8888999900001111222233334444555566667777888899990000111122223333',
      altText: 'Concert Stage Setup',
      attribution: 'Tour Photographer',
      licenseType: 'editorial-use-only',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 180000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 65000,
      aspectRatio: 1.5,
      uploadedBy: testAuthorId,
    });

    const article = await Article.create({
      title: 'Stadium Tour Dates Added',
      slug: 'stadium-tour-dates-added',
      summary: 'Second leg announced due to overwhelming fan demand.',
      categoryId: category._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
    });

    // Revision snapshot references the media asset
    await ArticleVersion.create({
      articleId: article._id,
      versionNumber: 1,
      title: article.title,
      slug: article.slug,
      summary: article.summary,
      categoryId: category._id,
      heroImageId: media._id,
      authorId: testAuthorId,
      editedBy: testAuthorId,
      changeType: 'save',
      expiresAt: null,
    });

    await expect(
      mediaService.safeDelete(media._id.toString(), {
        id: 'admin_1',
        email: 'admin@trendline.news',
        role: USER_ROLE.ADMIN,
      }),
    ).rejects.toThrow(/permanently referenced by article revision/);
  });

  it('should allow deletion of an unreferenced media asset', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    const media = await MediaAsset.create({
      checksum: '9999000011112222333344445555666677778888999900001111222233334444',
      altText: 'Unused B-roll Image',
      attribution: 'Staff',
      licenseType: 'editorial-use-only',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 150000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 50000,
      aspectRatio: 1.5,
      uploadedBy: testAuthorId,
    });

    const result = await mediaService.safeDelete(media._id.toString(), {
      id: 'admin_1',
      email: 'admin@trendline.news',
      role: USER_ROLE.ADMIN,
    });

    expect(result.success).toBe(true);
    const inDb = await MediaAsset.findById(media._id);
    expect(inDb).toBeNull();
  });
});
