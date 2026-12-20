import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateBucketCommand, HeadBucketCommand, NotFound, S3Client } from '@aws-sdk/client-s3';

@Injectable()
export class StorageService implements OnModuleInit {
  readonly client: S3Client;
  readonly bucket: string;
  // Set for local SeaweedFS; left out to use real Amazon S3.
  private readonly endpoint: string | undefined;
  private readonly logger = new Logger(StorageService.name);

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.endpoint = config.get<string>('S3_ENDPOINT') || undefined;
    this.client = new S3Client({
      endpoint: this.endpoint,
      region: config.get<string>('S3_REGION') || 'us-east-1',
      forcePathStyle: Boolean(this.endpoint),
      requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_KEY'),
      },
    });
  }

  async onModuleInit() {
    try {
      await this.checkBucket();
    } catch (err) {
      // Only SeaweedFS gets an auto-created bucket. On AWS the bucket is made in the console.
      if (!this.endpoint || !(err instanceof NotFound)) throw err;
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
    const where = this.endpoint ? `SeaweedFS at ${this.endpoint}` : `Amazon S3 (${await this.client.config.region()})`;
    this.logger.log(`Storage: bucket "${this.bucket}" on ${where}`);
  }

  checkBucket() {
    return this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
  }
}