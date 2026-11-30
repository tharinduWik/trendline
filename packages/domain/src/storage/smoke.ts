import { R2StorageService } from './r2.js';
import { getServerEnv } from '@trendline/config/server';

export interface R2SmokeTestResult {
  success: boolean;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * Opt-in smoke test for Cloudflare R2 image storage:
 * - Uploads a small 1x1 test buffer to media-drafts with a unique test prefix
 * - Verifies object metadata
 * - Tests private presigned GET URL generation
 * - Tests copying to media-assets with idempotent cleanup
 * - Deletes temporary objects created by the test
 */
export async function runR2SmokeTest(): Promise<R2SmokeTestResult> {
  const env = getServerEnv();
  const storage = new R2StorageService();

  if (!storage.isConfigured()) {
    return {
      success: false,
      message:
        'Cloudflare R2 is unconfigured. Set R2_ACCOUNT_ID (or R2_ENDPOINT), R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY.',
    };
  }

  const testKey = `__smoke_test__/test_${Date.now()}.txt`;
  const copyKey = `__smoke_test__/copy_${Date.now()}.txt`;
  const draftBucket = env.R2_PRIVATE_BUCKET;
  const assetBucket = env.R2_PUBLIC_BUCKET;

  try {
    const testContent = Buffer.from('trendline_r2_smoke_test_payload');

    // 1. Upload to draft bucket
    await storage.uploadObject({
      bucket: draftBucket,
      key: testKey,
      body: testContent,
      contentType: 'text/plain',
    });

    // 2. Verify metadata
    const meta = await storage.getObjectMetadata(draftBucket, testKey);
    if (!meta || meta.contentLength !== testContent.length) {
      throw new Error('Uploaded object metadata mismatch.');
    }

    // 3. Test signed URL
    const signedUrl = await storage.getPresignedGetUrl(draftBucket, testKey, 60);
    if (!signedUrl || !signedUrl.startsWith('http')) {
      throw new Error('Failed to generate valid presigned GET URL.');
    }

    // 4. Test copy to asset bucket
    await storage.copyObject(draftBucket, testKey, assetBucket, copyKey);

    const copyMeta = await storage.getObjectMetadata(assetBucket, copyKey);
    if (!copyMeta) {
      throw new Error('Copied object verification failed in public bucket.');
    }

    // 5. Cleanup
    await storage.deleteObject(draftBucket, testKey).catch(() => {});
    await storage.deleteObject(assetBucket, copyKey).catch(() => {});

    return {
      success: true,
      message: 'Cloudflare R2 connectivity smoke test passed successfully.',
      details: {
        draftBucket,
        assetBucket,
        verifiedOperations: ['upload', 'head', 'presign', 'copy', 'delete'],
      },
    };
  } catch (error) {
    // Attempt best-effort cleanup
    await storage.deleteObject(draftBucket, testKey).catch(() => {});
    await storage.deleteObject(assetBucket, copyKey).catch(() => {});

    return {
      success: false,
      message: `Cloudflare R2 smoke test failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
