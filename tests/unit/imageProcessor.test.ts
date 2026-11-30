import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { ImageProcessor } from '@trendline/domain';

describe('ImageProcessor — Single Optimized Image Strategy (Phase 05)', () => {
  it('should inspect and validate JPEG, PNG, and WebP images', async () => {
    const jpegBuffer = await sharp({
      create: { width: 800, height: 600, channels: 3, background: { r: 50, g: 50, b: 50 } },
    })
      .jpeg()
      .toBuffer();

    const meta = await ImageProcessor.inspect(jpegBuffer);
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(600);
    expect(meta.format).toBe('jpeg');
    expect(meta.sizeBytes).toBe(jpegBuffer.length);
  });

  it('should reject SVG and vector formats to prevent XSS and security vulnerabilities', async () => {
    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect /></svg>',
    );
    await expect(ImageProcessor.inspect(svgBuffer)).rejects.toThrow(
      /Vector formats \(SVG\/XML\/HTML\) are strictly prohibited/,
    );
  });

  it('should reject corrupted image data', async () => {
    const corruptBuffer = Buffer.from('NOT_A_VALID_IMAGE_BUFFER_DATA_HERE');
    await expect(ImageProcessor.inspect(corruptBuffer)).rejects.toThrow(
      /Invalid or corrupted image/,
    );
  });

  it('should generate exactly ONE optimized WebP image without upscaling smaller inputs', async () => {
    // 800x600 input (smaller than 1200px max limit)
    const inputBuffer = await sharp({
      create: { width: 800, height: 600, channels: 3, background: { r: 100, g: 150, b: 200 } },
    })
      .png()
      .toBuffer();

    const result = await ImageProcessor.processSingleImage(inputBuffer);

    expect(result.format).toBe('webp');
    // Did NOT upscale: width remains 800, height remains 600
    expect(result.width).toBe(800);
    expect(result.height).toBe(600);
    expect(result.aspectRatio).toBe(1.3333);
    expect(result.optimizedBuffer.length).toBeGreaterThan(0);
    expect(result.blurDataUrl).toMatch(/^data:image\/webp;base64,/);
    expect(result.checksum).toHaveLength(64);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('should downscale large images exceeding 1200px to fit within 1200x1200 maintaining aspect ratio', async () => {
    // 2400x1600 input (3:2 ratio)
    const largeBuffer = await sharp({
      create: { width: 2400, height: 1600, channels: 3, background: { r: 255, g: 100, b: 50 } },
    })
      .jpeg()
      .toBuffer();

    const result = await ImageProcessor.processSingleImage(largeBuffer);

    expect(result.format).toBe('webp');
    // Fitted inside 1200x1200: 2400 -> 1200, 1600 -> 800
    expect(result.width).toBe(1200);
    expect(result.height).toBe(800);
    expect(result.aspectRatio).toBe(1.5);
    expect(result.originalWidth).toBe(2400);
    expect(result.originalHeight).toBe(1600);
    expect(result.sizeBytes).toBeLessThan(largeBuffer.length);
  });

  it('should compute deterministic SHA-256 checksum for duplicate detection', async () => {
    const bufferA = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 20, g: 30, b: 40 } },
    })
      .webp()
      .toBuffer();

    const checksum1 = ImageProcessor.computeChecksum(bufferA);
    const checksum2 = ImageProcessor.computeChecksum(bufferA);
    expect(checksum1).toBe(checksum2);
    expect(checksum1).toMatch(/^[0-9a-f]{64}$/);
  });
});
