import { Module } from '@nestjs/common';
import { FilesController } from './files.controller.js';
import { FilesService } from './files.service.js';
import { UploadCleanupService } from './upload-cleanup.service.js';
import { ViewerService } from './viewer.service.js';

@Module({ controllers: [FilesController], providers: [FilesService, UploadCleanupService, ViewerService] })
export class FilesModule {}