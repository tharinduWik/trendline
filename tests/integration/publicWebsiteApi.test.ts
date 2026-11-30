import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  Article,
  ArticleVersion,
  Category,
  Celebrity,
  MediaAsset,
  NewsletterSubscriber,
  Tag,
  User,
} from '@trendline/database';
import { createApp } from '../../apps/api/src/app.js';
import { connectTestDb, disconnectTestDb } from '../testDbHelper.js';

describe('Phase 06 public website API', () => {
  const app = createApp();
  const runId = `phase06-${Date.now()}`;
  const freeSlug = `${runId}-immutable-story`;
  const premiumSlug = `${runId}-premium-story`;
  const draftSlug = `${runId}-unpublished-story`;
  const categorySlug = `${runId}-culture`;
  const celebritySlug = `${runId}-performer`;
  const tagSlug = `${runId}-festival`;
  let freeArticleId = '';
  let authorSlug = '';
  const readerIds: string[] = [];

  beforeAll(async () => {
    await connectTestDb();
    await ArticleVersion.init();

    const [category, celebrity, _tag, author] = await Promise.all([
      Category.create({
        name: `Culture ${runId}`,
        slug: categorySlug,
        description: 'Isolated Phase 06 category.',
        displayOrder: 999,
        isActive: true,
      }),
      Celebrity.create({
        name: `Performer ${runId}`,
        slug: celebritySlug,
        aliases: [],
        bio: 'An isolated public profile used only by the Phase 06 test.',
        primaryNiche: 'Film',
        isActive: true,
      }),
      Tag.create({ name: `Festival ${runId}`, slug: tagSlug }),
      User.create({
        name: `Public Author ${runId}`,
        email: `${runId}@example.test`,
        emailVerified: true,
        role: 'writer',
        status: 'active',
        bio: 'Isolated test author.',
      }),
    ]);
    authorSlug = `public-author-${runId}`;

    const [safeMedia, unsafeMedia] = await Promise.all([
      MediaAsset.create({
        checksum: `${runId}-safe`,
        originalFilename: 'phase06-safe.webp',
        status: 'approved',
        libraryVisibility: 'public_library',
        bucket: 'media-assets',
        licenseType: 'owned',
        attribution: 'Trendline isolated test asset',
        modificationPermissions: 'allowCropAndResize',
        altText: 'Neutral isolated test artwork',
        rightsVerificationStatus: 'verified',
        originalDimensions: { width: 1600, height: 900 },
        originalMimeType: 'image/webp',
        originalSizeBytes: 1000,
        optimizedDimensions: { width: 1200, height: 675 },
        optimizedMimeType: 'image/webp',
        optimizedSizeBytes: 800,
        aspectRatio: 16 / 9,
        focalPoint: { x: 0.5, y: 0.5 },
        processingStatus: 'completed',
        publicUrl: 'https://media.example.test/phase06-safe.webp',
        uploadedBy: author._id.toString(),
      }),
      MediaAsset.create({
        checksum: `${runId}-unsafe`,
        originalFilename: 'phase06-private.webp',
        status: 'draft',
        libraryVisibility: 'private_draft',
        bucket: 'media-drafts',
        licenseType: 'unknown',
        attribution: 'Not approved',
        altText: 'Private test draft',
        rightsVerificationStatus: 'unverified',
        originalDimensions: { width: 800, height: 450 },
        originalMimeType: 'image/webp',
        originalSizeBytes: 500,
        optimizedDimensions: { width: 800, height: 450 },
        optimizedMimeType: 'image/webp',
        optimizedSizeBytes: 400,
        aspectRatio: 16 / 9,
        processingStatus: 'completed',
        publicUrl: 'https://media.example.test/private-must-not-leak.webp',
        uploadedBy: author._id.toString(),
      }),
    ]);

    const publishedAt = new Date('2026-01-10T12:00:00.000Z');
    const free = await Article.create({
      slug: freeSlug,
      title: 'Mutable draft title must not leak',
      summary: 'Mutable draft summary must not leak.',
      bodyJson: { type: 'doc', content: [] },
      bodyText: 'MUTABLE_DRAFT_SECRET',
      creationMethod: 'MANUAL',
      status: 'PUBLISHED',
      isFeatured: true,
      isPremium: false,
      readTimeMinutes: 4,
      categoryId: category._id,
      celebrityIds: [celebrity._id],
      tags: [tagSlug],
      heroImageId: unsafeMedia._id,
      authorId: author._id.toString(),
      sources: [],
      approvedVersion: 1,
      publishedVersion: 1,
      version: 2,
      publishedAt,
      isDemo: false,
    });
    freeArticleId = free._id.toString();
    await ArticleVersion.create([
      {
        articleId: free._id,
        versionNumber: 1,
        title: 'Immutable Festival Story',
        subtitle: 'Published snapshot subtitle',
        slug: freeSlug,
        summary: 'The immutable published summary.',
        excerpt: 'A safe public excerpt.',
        bodyJson: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Published snapshot body.' }],
            },
          ],
        },
        bodyText: 'Published snapshot body festival',
        categoryId: category._id,
        celebrityIds: [celebrity._id],
        tags: [tagSlug],
        heroImageId: safeMedia._id,
        inlineMediaIds: [unsafeMedia._id],
        sources: [
          {
            title: 'Primary source',
            url: 'https://example.test/source',
            publisher: 'Example',
          },
        ],
        seo: { metaTitle: 'Immutable Festival Story | Trendline' },
        isPremium: false,
        isFeatured: true,
        authorId: author._id.toString(),
        editedBy: author._id.toString(),
        changeType: 'publish',
        expiresAt: null,
      },
      {
        articleId: free._id,
        versionNumber: 2,
        title: 'MUTABLE_DRAFT_SECRET',
        slug: `${freeSlug}-draft`,
        summary: 'MUTABLE_DRAFT_SECRET',
        bodyText: 'MUTABLE_DRAFT_SECRET',
        categoryId: category._id,
        celebrityIds: [],
        tags: [],
        inlineMediaIds: [],
        sources: [],
        isPremium: false,
        isFeatured: false,
        authorId: author._id.toString(),
        editedBy: author._id.toString(),
        changeType: 'save',
        expiresAt: new Date('2030-01-01T00:00:00.000Z'),
      },
    ]);

    const premium = await Article.create({
      slug: premiumSlug,
      title: 'Premium snapshot',
      summary: 'Premium summary.',
      creationMethod: 'MANUAL',
      status: 'PUBLISHED',
      isPremium: true,
      readTimeMinutes: 3,
      categoryId: category._id,
      celebrityIds: [],
      tags: [],
      authorId: author._id.toString(),
      sources: [],
      approvedVersion: 1,
      publishedVersion: 1,
      version: 1,
      publishedAt: new Date('2026-01-09T12:00:00.000Z'),
      isDemo: false,
    });
    await ArticleVersion.create({
      articleId: premium._id,
      versionNumber: 1,
      title: 'Premium snapshot',
      slug: premiumSlug,
      summary: 'Premium summary.',
      excerpt: 'Premium preview excerpt.',
      bodyJson: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'PREMIUM_SECRET' }] }],
      },
      bodyText: 'PREMIUM_SECRET',
      categoryId: category._id,
      celebrityIds: [],
      tags: [],
      inlineMediaIds: [],
      sources: [],
      isPremium: true,
      isFeatured: false,
      authorId: author._id.toString(),
      editedBy: author._id.toString(),
      changeType: 'publish',
      expiresAt: null,
    });

    const draft = await Article.create({
      slug: draftSlug,
      title: 'Unpublished story',
      summary: 'Must remain private.',
      creationMethod: 'MANUAL',
      status: 'DRAFT',
      categoryId: category._id,
      authorId: author._id.toString(),
      sources: [],
      version: 1,
      isDemo: false,
    });
    await ArticleVersion.create({
      articleId: draft._id,
      versionNumber: 1,
      title: 'Unpublished story',
      slug: draftSlug,
      summary: 'Must remain private.',
      bodyText: 'UNPUBLISHED_SECRET',
      categoryId: category._id,
      celebrityIds: [],
      tags: [],
      inlineMediaIds: [],
      sources: [],
      isPremium: false,
      isFeatured: false,
      authorId: author._id.toString(),
      editedBy: author._id.toString(),
      changeType: 'save',
      expiresAt: new Date('2030-01-01T00:00:00.000Z'),
    });
  }, 30_000);

  afterAll(async () => {
    const articles = await Article.find({ slug: { $in: [freeSlug, premiumSlug, draftSlug] } })
      .select('_id')
      .lean();
    const articleIds = articles.map(article => article._id);
    const db = mongoose.connection.db;
    const readerObjectIds = readerIds
      .filter(id => mongoose.Types.ObjectId.isValid(id))
      .map(id => new mongoose.Types.ObjectId(id));
    const readerIdentifiers = [...readerIds, ...readerObjectIds];
    await Promise.all([
      ArticleVersion.deleteMany({ articleId: { $in: articleIds } }),
      Article.deleteMany({ _id: { $in: articleIds } }),
      Category.deleteOne({ slug: categorySlug }),
      Celebrity.deleteOne({ slug: celebritySlug }),
      Tag.deleteOne({ slug: tagSlug }),
      User.deleteOne({ email: `${runId}@example.test` }),
      MediaAsset.deleteMany({ checksum: { $in: [`${runId}-safe`, `${runId}-unsafe`] } }),
      NewsletterSubscriber.deleteOne({ email: `${runId}@example.test` }),
      ...(db
        ? [
            db.collection('session').deleteMany({ userId: { $in: readerIdentifiers } }),
            db.collection('account').deleteMany({ userId: { $in: readerIdentifiers } }),
            db.collection('user').deleteMany({ _id: { $in: readerIdentifiers } }),
            db.collection('bookmarks').deleteMany({ userId: { $in: readerIdentifiers } }),
          ]
        : []),
    ]);
    await disconnectTestDb();
  });

  it('drives homepage and taxonomy pages exclusively from eligible published snapshots', async () => {
    const [home, category, celebrity, tag, author] = await Promise.all([
      request(app).get('/api/v1/public/home'),
      request(app).get(`/api/v1/public/categories/${categorySlug}`),
      request(app).get(`/api/v1/public/celebrities/${celebritySlug}`),
      request(app).get(`/api/v1/public/tags/${tagSlug}`),
      request(app).get(`/api/v1/public/authors/${authorSlug}`),
    ]);

    for (const response of [home, category, celebrity, tag, author]) {
      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).toContain('Immutable Festival Story');
      expect(JSON.stringify(response.body)).not.toContain('MUTABLE_DRAFT_SECRET');
      expect(JSON.stringify(response.body)).not.toContain('UNPUBLISHED_SECRET');
    }
    expect(home.headers['cache-control']).toContain('max-age=0');
  });

  it('returns immutable article content and only approved public media', async () => {
    const response = await request(app).get(`/api/v1/public/articles/${freeSlug}`);
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(freeArticleId);
    expect(response.body.data.title).toBe('Immutable Festival Story');
    expect(response.body.data.bodyHtml).toContain('Published snapshot body.');
    expect(response.body.data.heroImage.url).toContain('phase06-safe.webp');
    expect(response.body.data.inlineMedia).toEqual([]);
    expect(JSON.stringify(response.body)).not.toContain('MUTABLE_DRAFT_SECRET');
    expect(JSON.stringify(response.body)).not.toContain('private-must-not-leak');
  });

  it('omits premium body content server-side for an anonymous reader', async () => {
    const response = await request(app).get(`/api/v1/public/articles/${premiumSlug}`);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.body.data.isPaywalled).toBe(true);
    expect(response.body.data.bodyHtml).toBeUndefined();
    expect(response.body.data.bodyJson).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain('PREMIUM_SECRET');
  });

  it('supports indexed search without exposing unpublished or mutable drafts', async () => {
    const response = await request(app).get('/api/v1/public/search?q=festival');
    expect(response.status).toBe(200);
    expect(response.body.data.some((item: { slug: string }) => item.slug === freeSlug)).toBe(true);
    expect(JSON.stringify(response.body)).not.toContain('MUTABLE_DRAFT_SECRET');
    expect(JSON.stringify(response.body)).not.toContain('UNPUBLISHED_SECRET');
  });

  it('rejects unpublished slugs', async () => {
    const response = await request(app).get(`/api/v1/public/articles/${draftSlug}`);
    expect(response.status).toBe(404);
  });

  it('requires explicit newsletter consent and stores the isolated subscription', async () => {
    const rejected = await request(app)
      .post('/api/v1/public/newsletter')
      .send({ email: `${runId}@example.test`, consent: false, source: 'homepage' });
    expect(rejected.status).toBe(400);

    const accepted = await request(app)
      .post('/api/v1/public/newsletter')
      .send({ email: `${runId}@example.test`, consent: true, source: 'homepage' });
    expect(accepted.status).toBe(201);
    expect(accepted.headers['cache-control']).toBe('private, no-store');
    expect(accepted.body.data.deliveryAvailable).toBe(false);
    const subscriber = await NewsletterSubscriber.findOne({
      email: `${runId}@example.test`,
    }).lean();
    expect(subscriber?.status).toBe('subscribed');
    expect(subscriber?.unsubscribeTokenHash).toHaveLength(64);
  });

  it('keeps bookmarks authenticated, persistent, and scoped to their owner', async () => {
    const firstAgent = request.agent(app);
    const firstEmail = `reader-one-${runId}@example.test`;
    const signup = await firstAgent
      .post('/api/auth/sign-up/email')
      .set('Origin', 'http://localhost:3000')
      .send({ name: 'Phase 06 Reader One', email: firstEmail, password: 'ReaderPassword123!' });
    expect(signup.status).toBe(200);
    readerIds.push(signup.body.user.id);

    const saved = await firstAgent.post(`/api/v1/account/bookmarks/${freeArticleId}`);
    expect(saved.status).toBe(201);
    expect(saved.body.data.bookmarked).toBe(true);
    const firstList = await firstAgent.get('/api/v1/account/bookmarks');
    expect(firstList.status).toBe(200);
    expect(firstList.headers['cache-control']).toBe('private, no-store');
    expect(firstList.body.data).toHaveLength(1);
    expect(firstList.body.data[0].article.slug).toBe(freeSlug);

    const secondAgent = request.agent(app);
    const secondEmail = `reader-two-${runId}@example.test`;
    const secondSignup = await secondAgent
      .post('/api/auth/sign-up/email')
      .set('Origin', 'http://localhost:3000')
      .send({ name: 'Phase 06 Reader Two', email: secondEmail, password: 'ReaderPassword123!' });
    expect(secondSignup.status).toBe(200);
    readerIds.push(secondSignup.body.user.id);
    const secondList = await secondAgent.get('/api/v1/account/bookmarks');
    expect(secondList.status).toBe(200);
    expect(secondList.body.data).toEqual([]);

    const removed = await firstAgent.delete(`/api/v1/account/bookmarks/${freeArticleId}`);
    expect(removed.status).toBe(200);
    const emptyList = await firstAgent.get('/api/v1/account/bookmarks');
    expect(emptyList.body.data).toEqual([]);
  });
});
