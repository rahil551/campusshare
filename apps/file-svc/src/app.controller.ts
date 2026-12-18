import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';
import { StorageService } from './storage/storage.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Get('health')
  async health() {
    await Promise.all([this.prisma.$queryRaw`SELECT 1`, this.storage.checkBucket()]);
    return { status: 'OK', db: 'up', storage: 'up' };
  }
}