import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getServerEnv } from '@trendline/config/server';

export interface StorageUploadParams {
  bucket: string;
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
  cacheControl?: string;
}

export interface StorageObjectMetadata {
  contentType?: string;
  contentLength?: number;
  etag?: string;
  lastModified?: Date;
  metadata?: Record<string, string>;
}

export class R2StorageService {
  private client: S3Client | null = null;

  constructor(customClient?: S3Client) {
    if (customClient) {
      this.client = customClient;
    }
  }

  private getClient(): S3Client {
    if (this.client) return this.client;

    const env = getServerEnv();

    if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
      throw new Error('[R2 Storage Error] R2 credentials are not configured.');
    }

    // Cloudflare R2 endpoint format: https://<account_id>.r2.cloudflarestorage.com
    const endpoint =
      env.R2_ENDPOINT ||
      (env.R2_ACCOUNT_ID ? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined);

    if (!endpoint) {
      throw new Error('[R2 Storage Error] Neither R2_ENDPOINT nor R2_ACCOUNT_ID is configured.');
    }

    this.client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });

    return this.client;
  }

  public isConfigured(): boolean {
    const env = getServerEnv();
    return Boolean(
      (env.R2_ENDPOINT || env.R2_ACCOUNT_ID) && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
    );
  }

  public async uploadObject(params: StorageUploadParams): Promise<void> {
    const client = this.getClient();
    await client.send(
      new PutObjectCommand({
        Bucket: params.bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        Metadata: params.metadata,
        CacheControl: params.cacheControl || 'public, max-age=31536000, immutable',
      }),
    );
  }

  public async getObjectMetadata(
    bucket: string,
    key: string,
  ): Promise<StorageObjectMetadata | null> {
    const client = this.getClient();
    try {
      const response = await client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
      return {
        contentType: response.ContentType,
        contentLength: response.ContentLength,
        etag: response.ETag,
        lastModified: response.LastModified,
        metadata: response.Metadata,
      };
    } catch (err: unknown) {
      const error = err as { name?: string; $metadata?: { httpStatusCode?: number } };
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return null;
      }
      throw err;
    }
  }

  public async objectExists(bucket: string, key: string): Promise<boolean> {
    const meta = await this.getObjectMetadata(bucket, key);
    return meta !== null;
  }

  public async deleteObject(bucket: string, key: string): Promise<void> {
    const client = this.getClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }

  public async getPresignedGetUrl(
    bucket: string,
    key: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    const client = this.getClient();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  }

  public async copyObject(
    sourceBucket: string,
    sourceKey: string,
    destBucket: string,
    destKey: string,
  ): Promise<void> {
    const client = this.getClient();
    // In S3 API, CopySource is url-encoded: "sourceBucket/sourceKey"
    const copySource = `${sourceBucket}/${encodeURIComponent(sourceKey)}`;
    await client.send(
      new CopyObjectCommand({
        CopySource: copySource,
        Bucket: destBucket,
        Key: destKey,
      }),
    );
  }
}
