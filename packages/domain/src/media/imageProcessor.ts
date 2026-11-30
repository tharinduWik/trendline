import sharp from 'sharp';
import crypto from 'node:crypto';
import { getServerEnv } from '@trendline/config/server';

export interface ImageMetadata {
  width: number;
  height: number;
  format?: string;
  sizeBytes: number;
}

export interface OptimizedImageResult {
  optimizedBuffer: Buffer;
  width: number;
  height: number;
  format: 'webp';
  sizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  originalSizeBytes: number;
  originalFormat: string;
  checksum: string; // SHA-256 of original buffer
  blurDataUrl: string; // base64 blur preview data URL
  aspectRatio: number;
  compressionRatio: number; // percentage saved, e.g. 65.4%
  durationMs: number;
}

/**
 * Async mutex to strictly serialize Sharp processing (concurrency = 1)
 * to keep memory and CPU low for single VPS and Vercel environments.
 */
class ProcessingMutex {
  private queue: Promise<void> = Promise.resolve();

  public async run<T>(fn: () => Promise<T>): Promise<T> {
    const res = this.queue.then(fn);
    this.queue = res.then(
      () => {},
      () => {},
    );
    return res;
  }
}

const processingMutex = new ProcessingMutex();

export class ImageProcessor {
  private static ALLOWED_FORMATS = new Set(['jpeg', 'jpg', 'png', 'webp']);

  /**
   * Validate image buffer and inspect metadata
   */
  public static async inspect(buffer: Buffer): Promise<ImageMetadata> {
    const env = getServerEnv();
    const maxPixels = env.IMAGE_MAX_PIXELS || 25_000_000;
    const maxSizeBytes = (env.IMAGE_MAX_UPLOAD_MB || 10) * 1024 * 1024;

    if (buffer.length > maxSizeBytes) {
      throw new Error(
        `[ImageProcessor] File size exceeds maximum limit of ${env.IMAGE_MAX_UPLOAD_MB || 10} MB.`,
      );
    }

    // Reject files that start with < (SVG, HTML, XML, PHP)
    const header = buffer.subarray(0, 100).toString('utf8').trim().toLowerCase();
    if (header.startsWith('<') || header.includes('<svg') || header.includes('<?xml')) {
      throw new Error('[ImageProcessor] Vector formats (SVG/XML/HTML) are strictly prohibited.');
    }

    try {
      const image = sharp(buffer, { limitInputPixels: maxPixels, failOnError: true });
      const metadata = await image.metadata();

      if (!metadata.format || !this.ALLOWED_FORMATS.has(metadata.format.toLowerCase())) {
        throw new Error(
          `[ImageProcessor] Unsupported format '${metadata.format}'. Only JPEG, PNG, and WebP are allowed.`,
        );
      }

      if (!metadata.width || !metadata.height) {
        throw new Error('[ImageProcessor] Corrupt image: missing width or height.');
      }

      const pixelCount = metadata.width * metadata.height;
      if (pixelCount > maxPixels) {
        throw new Error(
          `[ImageProcessor] Image resolution of ${pixelCount} pixels exceeds the 25 megapixel limit.`,
        );
      }

      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format.toLowerCase(),
        sizeBytes: buffer.length,
      };
    } catch (err: any) {
      if (err.message?.includes('[ImageProcessor]')) throw err;
      throw new Error(`[ImageProcessor] Invalid or corrupted image: ${err.message}`);
    }
  }

  /**
   * Calculate SHA-256 hash of image buffer for duplicate detection
   */
  public static computeChecksum(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Single-Image Optimization Pipeline:
   * - Strict concurrency = 1 (low memory & CPU)
   * - EXIF orientation correction
   * - Max 1200x1200px (without enlargement)
   * - WebP @ quality 75
   * - Metadata stripped
   * - Generates 16px blur placeholder data URI
   */
  public static async processSingleImage(buffer: Buffer): Promise<OptimizedImageResult> {
    return processingMutex.run(async () => {
      const startTime = Date.now();
      const meta = await this.inspect(buffer);
      const checksum = this.computeChecksum(buffer);
      const env = getServerEnv();

      const maxWidth = env.IMAGE_MAX_WIDTH || 1200;
      const maxHeight = env.IMAGE_MAX_HEIGHT || 1200;
      const quality = env.IMAGE_QUALITY || 75;

      // 1. Process main single WebP image
      const pipeline = sharp(buffer, {
        limitInputPixels: env.IMAGE_MAX_PIXELS || 25_000_000,
        failOnError: true,
      })
        .rotate() // Auto EXIF orientation correction
        .resize({
          width: maxWidth,
          height: maxHeight,
          fit: 'inside', // preserve aspect ratio
          withoutEnlargement: true, // never upscale
        })
        .webp({
          quality,
          effort: 4,
        });

      const optimizedBuffer = await pipeline.toBuffer();
      const optimizedMeta = await sharp(optimizedBuffer).metadata();

      const outWidth = optimizedMeta.width || meta.width;
      const outHeight = optimizedMeta.height || meta.height;
      const aspectRatio = Number((outWidth / outHeight).toFixed(4));
      const optimizedSizeBytes = optimizedBuffer.length;
      const compressionRatio = Number(
        (((meta.sizeBytes - optimizedSizeBytes) / meta.sizeBytes) * 100).toFixed(1),
      );

      // 2. Generate tiny 16px blur placeholder for instant Next.js rendering
      const blurBuffer = await sharp(buffer)
        .rotate()
        .resize({ width: 16, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 20 })
        .toBuffer();
      const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

      return {
        optimizedBuffer,
        width: outWidth,
        height: outHeight,
        format: 'webp',
        sizeBytes: optimizedSizeBytes,
        originalWidth: meta.width,
        originalHeight: meta.height,
        originalSizeBytes: meta.sizeBytes,
        originalFormat: meta.format || 'unknown',
        checksum,
        blurDataUrl,
        aspectRatio,
        compressionRatio,
        durationMs: Date.now() - startTime,
      };
    });
  }
}
