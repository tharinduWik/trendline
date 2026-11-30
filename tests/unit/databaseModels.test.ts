import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  User,
  Article,
  ArticleVersion,
  MediaAsset,
  SubscriptionPlan,
  AiBudget,
} from '@trendline/database';

describe('Database Models & Schema Validation', () => {
  it('instantiates User model schema with required fields and defaults', () => {
    const user = new User({
      name: 'Test Editor',
      email: 'editor@trendline.news',
    });

    expect(user.role).toBe('reader');
    expect(user.status).toBe('active');
    expect(user.emailVerified).toBe(false);

    const validationError = user.validateSync();
    expect(validationError).toBeUndefined();
  });

  it('rejects invalid roles on User model', () => {
    const user = new User({
      name: 'Invalid User',
      email: 'invalid@trendline.news',
      role: 'hacker_role' as any,
    });

    const error = user.validateSync();
    expect(error?.errors.role).toBeDefined();
  });

  it('validates Article model schema and default optimistic concurrency version', () => {
    const article = new Article({
      title: 'Breaking Celebrity News Headline',
      slug: 'breaking-celebrity-news-headline',
      summary: 'This is the summary of the article.',
      creationMethod: 'MANUAL',
      authorId: '507f191e810c19729de860ea',
      categoryId: new mongoose.Types.ObjectId(),
    });

    expect(article.version).toBe(1);
    expect(article.status).toBe('DRAFT');
    expect(article.isPremium).toBe(false);

    const error = article.validateSync();
    expect(error).toBeUndefined();
  });

  it('validates ArticleVersion schema with source tracking', () => {
    const version = new ArticleVersion({
      articleId: new mongoose.Types.ObjectId(),
      versionNumber: 1,
      title: 'Snapshot Title',
      slug: 'snapshot-title',
      summary: 'Snapshot summary.',
      categoryId: new mongoose.Types.ObjectId(),
      authorId: '507f191e810c19729de860ea',
      editedBy: '507f191e810c19729de860ea',
      changeType: 'save',
      expiresAt: null,
      sources: [{ url: 'https://example.com/source', title: 'Example Source' }],
    });

    const error = version.validateSync();
    expect(error).toBeUndefined();
  });

  it('validates MediaAsset rights verification state and constraints', () => {
    const asset = new MediaAsset({
      checksum: 'a'.repeat(64),
      assetVersion: 1,
      status: 'draft',
      libraryVisibility: 'private_draft',
      bucket: 'media-drafts',
      attribution: 'Getty Images',
      licenseType: 'editorial',
      modificationPermissions: 'allowCropAndResize',
      altText: 'Red carpet arrival',
      rightsVerificationStatus: 'unverified',
      originalDimensions: { width: 1920, height: 1080 },
      originalMimeType: 'image/jpeg',
      originalSizeBytes: 1024 * 500,
      optimizedDimensions: { width: 1200, height: 675 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 1024 * 200,
      aspectRatio: 1.777,
      r2Keys: {},
      uploadedBy: '507f191e810c19729de860ea',
    });

    expect(asset.rightsVerificationStatus).toBe('unverified');

    const error = asset.validateSync();
    expect(error).toBeUndefined();
  });

  it('validates AiBudget model micro-USD atomic schema', () => {
    const budget = new AiBudget({
      periodType: 'monthly',
      periodKey: '2026-11',
      spentMicroUsd: 100_000,
      reservedMicroUsd: 50_000,
    });

    const error = budget.validateSync();
    expect(error).toBeUndefined();
  });

  it('validates SubscriptionPlan interval and price validation', () => {
    const plan = new SubscriptionPlan({
      planId: 'plus_monthly',
      name: 'Trendline Plus Monthly',
      priceCents: 499,
      billingInterval: 'month',
      features: ['Ad-free experience'],
    });

    const error = plan.validateSync();
    expect(error).toBeUndefined();
  });
});
