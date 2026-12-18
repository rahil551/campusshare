import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { createFileSchema, crunchSchema, listPublicSchema, updateFileSchema } from './files.schema.js';
import type { CreateFileInput, CrunchQuery, ListPublicQuery, UpdateFileInput } from './files.schema.js';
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

  @Get('mine')
  listMine(@CurrentUser() user: AuthUser) {
    return this.files.listMine(user);
  }

  @Get('public')
  listPublic(@CurrentUser() user: AuthUser, @Query(new ZodPipe(listPublicSchema)) query: ListPublicQuery) {
    return this.files.listPublic(user, query);
  }

  @Get('crunch')
  crunch(@CurrentUser() user: AuthUser, @Query(new ZodPipe(crunchSchema)) query: CrunchQuery) {
    return this.files.crunch(user, query);
  }

  @Get(':id/download')
  download(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.download(user, id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.findOne(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(updateFileSchema)) body: UpdateFileInput,
  ) {
    return this.files.update(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.remove(user, id);
  }
}