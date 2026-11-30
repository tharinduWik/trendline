import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MediaAsset } from '@trendline/database';
import { MediaService } from '@trendline/domain';
import { USER_ROLE } from '@trendline/shared';
import { connectTestDb, disconnectTestDb, isTestDbAvailable } from '../testDbHelper.js';

describe('Media Rights & Licensing Verification', () => {
  let mediaService: MediaService;

  beforeAll(async () => {
    await connectTestDb();
    mediaService = new MediaService();
  });

  afterAll(async () => {
    if (isTestDbAvailable()) {
      await MediaAsset.deleteMany({ uploadedBy: 'writer_123' });
    }
    await disconnectTestDb();
  });

  it('should initialize uploaded media with unverified rights status', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    const asset = await MediaAsset.create({
      checksum: '1111222233334444555566667777888899990000111122223333444455556666',
      originalFilename: 'test.webp',
      altText: 'Celebrity arriving at gala premiere',
      attribution: 'Staff Photographer',
      licenseType: 'editorial-use-only',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 450000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 120000,
      aspectRatio: 1.5,
      focalPoint: { x: 0.5, y: 0.5 },
      uploadedBy: 'writer_123',
    });

    expect(asset.rightsVerificationStatus).toBe('unverified');
    expect(asset.status).toBe('draft');
  });

  it('should allow an editor to approve rights and transition status to approved', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    const asset = await MediaAsset.create({
      checksum: '2222333344445555666677778888999900001111222233334444555566667777',
      originalFilename: 'licensed.webp',
      altText: 'Movie Director portrait',
      attribution: 'AP Photo / Press Kit',
      licenseType: 'directly-authorized',
      originalDimensions: { width: 1000, height: 1000 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 300000,
      optimizedDimensions: { width: 1000, height: 1000 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 95000,
      aspectRatio: 1,
      focalPoint: { x: 0.5, y: 0.5 },
      uploadedBy: 'writer_123',
    });

    const updated = await mediaService.reviewRights(
      asset._id.toString(),
      'verified',
      'Verified via studio PR media center handout terms.',
      { id: 'editor_456', email: 'editor@trendline.news', role: USER_ROLE.EDITOR },
    );

    expect(updated.rightsVerificationStatus).toBe('verified');
    expect(updated.status).toBe('approved');
    expect(updated.verifiedBy).toBe('editor_456');
    expect(updated.rightsReviewNotes).toContain('studio PR media center');
  });

  it('should reject rights review attempts from writers who lack MEDIA_VERIFY permission', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    const asset = await MediaAsset.create({
      checksum: '3333444455556666777788889999000011112222333344445555666677778888',
      originalFilename: 'unverified.webp',
      altText: 'Unverified paparazzi shot',
      attribution: 'Unknown Source',
      licenseType: 'unknown',
      originalDimensions: { width: 800, height: 600 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 200000,
      optimizedDimensions: { width: 800, height: 600 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 70000,
      aspectRatio: 1.3333,
      focalPoint: { x: 0.5, y: 0.5 },
      uploadedBy: 'writer_123',
    });

    await expect(
      mediaService.reviewRights(asset._id.toString(), 'verified', 'Self verification', {
        id: 'writer_123',
        email: 'writer@trendline.news',
        role: USER_ROLE.WRITER,
      }),
    ).rejects.toThrow(/Unauthorized/);
  });

  it('should enforce modification restrictions when license prohibits cropping (noModification)', async ctx => {
    if (!isTestDbAvailable()) {
      ctx.skip();
      return;
    }
    const asset = await MediaAsset.create({
      checksum: '4444555566667777888899990000111122223333444455556666777788889999',
      originalFilename: 'restricted.webp',
      altText: 'Artwork under NoDerivatives license',
      attribution: 'Artist / CC BY-ND',
      licenseType: 'creative-commons-nd',
      modificationPermissions: 'noModification',
      originalDimensions: { width: 1200, height: 800 },
      originalMimeType: 'image/webp',
      originalSizeBytes: 250000,
      optimizedDimensions: { width: 1200, height: 800 },
      optimizedMimeType: 'image/webp',
      optimizedSizeBytes: 80000,
      aspectRatio: 1.5,
      focalPoint: { x: 0.5, y: 0.5 },
      uploadedBy: 'writer_123',
    });

    await expect(
      mediaService.updateCropAndFocalPoint(
        asset._id.toString(),
        { x: 0.2, y: 0.8 },
        { '16:9': { x: 0, y: 0, width: 1200, height: 675 } },
        { id: 'editor_456', email: 'editor@trendline.news', role: USER_ROLE.EDITOR },
      ),
    ).rejects.toThrow(/Licensing restriction/);
  });
});
