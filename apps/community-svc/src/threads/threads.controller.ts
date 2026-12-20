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
import { JwtGuard, type AuthUser } from '../auth/jwt.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CreateThreadDto, ListThreadsQuery, ReplyDto } from './threads.dto.js';
import { ThreadsService } from './threads.service.js';

@Controller()
@UseGuards(JwtGuard)
export class ThreadsController {
  constructor(private readonly threads: ThreadsService) {}

  @Get('threads')
  list(@CurrentUser() user: AuthUser, @Query() q: ListThreadsQuery) {
    return this.threads.list(user, q);
  }

  @Post('threads')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateThreadDto) {
    return this.threads.create(user, dto);
  }

  @Get('threads/:id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.threads.get(user, id);
  }

  @Delete('threads/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.threads.remove(user, id);
  }

  @Post('threads/:id/replies')
  addReply(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplyDto) {
    return this.threads.addReply(user, id, dto.body);
  }

  @Patch('replies/:id')
  editReply(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplyDto) {
    return this.threads.editReply(user, id, dto.body);
  }

  @Delete('replies/:id')
  @HttpCode(204)
  removeReply(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.threads.removeReply(user, id);
  }
}
