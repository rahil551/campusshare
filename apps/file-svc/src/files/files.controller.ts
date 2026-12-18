import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { createFileSchema } from './files.schema.js';
import type { CreateFileInput } from './files.schema.js';
import { FilesService } from './files.service.js';

@Controller('files')
@UseGuards(JwtGuard)
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createFileSchema)) body: CreateFileInput) {
    return this.files.create(user, body);
  }

  @Post(':id/complete')
  complete(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.complete(user, id);
  }
}