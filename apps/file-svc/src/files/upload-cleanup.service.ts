import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';

const STALE_AFTER_MS = 60 * 60 * 1000; // 1 hour; upload URLs expire after 10 min
const RUN_EVERY_MS = 10 * 60 * 1000;
const BATCH_SIZE = 100;

@Injectable()
export class UploadCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UploadCleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  onModuleInit() {
    const run = () => this.run().catch((err: unknown) => this.logger.error(err));
    void run();
    this.timer = setInterval(run, RUN_EVERY_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async run() {
    const stale = await this.prisma.file.findMany({
      where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - STALE_AFTER_MS) } },
      select: { id: true, objectKey: true },
      take: BATCH_SIZE,
    });
    for (const file of stale) {
      await this.storage.client.send(new DeleteObjectCommand({ Bucket: this.storage.bucket, Key: file.objectKey }));
      await this.prisma.file.deleteMany({ where: { id: file.id, status: 'PENDING' } });
    }
    if (stale.length) this.logger.log(`Removed ${stale.length} stale upload(s)`);
  }
}