import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Article, MediaAsset, Category } from '@trendline/database';
import { PublishingService } from '@trendline/domain';
import { connectTestDb, disconnectTestDb, isTestDbAvailable } from '../testDbHelper.js';

async function getOrCreateCategory(name: string, slug: string) {
  const existing = await Category.findOne({ slug });
  if (existing) return existing;
  return Category.create({ name, slug, description: `${name} category` });
}

describe('Publication Readiness Engine', () => {
  let publishingService: PublishingService;
  const testAuthorId = 'user_pub_readiness';
  const movieSlug = 'movies-pub-readiness';
  const musicSlug = 'music-pub-readiness';
  const tvSlug = 'television-pub-readiness';
  const awardsSlug = 'awards-pub-readiness';

  beforeAll(async () => {
    await connectTestDb();
    publishingService = new PublishingService();
  });

  afterAll(async () => {
    if (isTestDbAvailable()) {
      await Article.deleteMany({ authorId: testAuthorId });
      await MediaAsset.deleteMany({ uploadedBy: testAuthorId });
      await Category.deleteMany({ slug: { $in: [movieSlug, musicSlug, tvSlug, awardsSlug] } });
    }
    await disconnectTestDb();
  });

  it('should block publication if article is not in APPROVED status', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'breaking-hollywood-news' });
    const category = await getOrCreateCategory('Movies', movieSlug);
    const article = await Article.create({
      title: 'Breaking Hollywood News',
      slug: 'breaking-hollywood-news',
      summary: 'Detailed summary of the breaking announcement.',
      bodyHtml: '<p>Complete story body text.</p>',
      status: 'DRAFT',
      version: 1,
      categoryId: category._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
    });

    const result = await publishingService.validatePublicationEligibility(article._id.toString());
    expect(result.eligible).toBe(false);
    expect(result.blockingIssues.some(i => i.includes("status is 'DRAFT'"))).toBe(true);
  });

  it('should block publication if working version does not match approved version', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'grammy-nominees-revealed' });
    const category = await getOrCreateCategory('Music', musicSlug);
    const article = await Article.create({
      title: 'Grammy Nominees Revealed',
      slug: 'grammy-nominees-revealed',
      summary: 'Full list of announced nominees.',
      bodyHtml: '<p>Complete story body text.</p>',
      status: 'APPROVED',
      version: 3,
      approvedVersion: 2, // Modified after approval!
      categoryId: category._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
    });

    const result = await publishingService.validatePublicationEligibility(article._id.toString());
    expect(result.eligible).toBe(false);
    expect(result.blockingIssues.some(i => i.includes('Version mismatch'))).toBe(true);
  });

  it('should block publication if featured image has unverified rights', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'emmy-winner-interview' });
    const category = await getOrCreateCategory('Television', tvSlug);
    const media = await MediaAsset.create({
      checksum: '5555666677778888999900001111222233334444555566667777888899990000',
      altText: 'TV Star on Red Carpet',
      attribution: 'Agency',
      licenseType: 'editorial-use-only',
      rightsVerificationStatus: 'unverified',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 200000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 75000,
      aspectRatio: 1.5,
      uploadedBy: testAuthorId,
    });

    const article = await Article.create({
      title: 'Emmy Winner Interview',
      slug: 'emmy-winner-interview',
      summary: 'Exclusive post-show reflections.',
      bodyHtml: '<p>Complete story body text.</p>',
      status: 'APPROVED',
      version: 2,
      approvedVersion: 2,
      categoryId: category._id,
      heroImageId: media._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
    });

    const result = await publishingService.validatePublicationEligibility(article._id.toString());
    expect(result.eligible).toBe(false);
    expect(result.blockingIssues.some(i => i.includes('Featured image rights status is'))).toBe(
      true,
    );
  });

  it('should confirm publication eligibility when all text, taxonomy, and media requirements pass', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    await Article.deleteMany({ slug: 'oscar-ceremony-production-timeline' });
    const category = await getOrCreateCategory('Awards', awardsSlug);
    const media = await MediaAsset.create({
      checksum: '6666777788889999000011112222333344445555666677778888999900001111',
      altText: 'Oscar Statuette Trophy Display',
      attribution: 'Academy Press Center',
      licenseType: 'directly-authorized',
      rightsVerificationStatus: 'verified',
      status: 'approved',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 250000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 85000,
      aspectRatio: 1.5,
      uploadedBy: testAuthorId,
    });

    const article = await Article.create({
      title: 'Oscar Ceremony Production Timeline Confirmed',
      slug: 'oscar-ceremony-production-timeline',
      summary: 'The Academy has locked in the master broadcast schedule for the upcoming gala.',
      bodyHtml: '<p>Comprehensive coverage of the ceremony preparations and production design.</p>',
      status: 'APPROVED',
      version: 1,
      approvedVersion: 1,
      categoryId: category._id,
      heroImageId: media._id,
      creationMethod: 'MANUAL',
      authorId: testAuthorId,
      sources: [
        {
          title: 'Official Academy Bulletin',
          url: 'https://oscars.org/press/bulletin',
          publisher: 'AMPAS',
          accessedAt: new Date(),
        },
      ],
    });

    const result = await publishingService.validatePublicationEligibility(article._id.toString());
    expect(result.eligible).toBe(true);
    expect(result.blockingIssues).toHaveLength(0);
    expect(result.passedChecks.length).toBeGreaterThan(4);
  });
});
