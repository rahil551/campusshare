import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { FileSvcClient } from './file-svc.client.js';
import { FilesController } from './files.controller.js';
import { RateLimitService } from '../common/rate-limit.service.js';

@Module({
  imports: [AuthModule],
  controllers: [FilesController],
  providers: [FileSvcClient, RateLimitService],
})
export class FilesModule {}