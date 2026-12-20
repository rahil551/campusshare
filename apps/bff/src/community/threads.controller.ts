import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { pick, qs, type ServiceClient } from '../common/service-client.js';
import { USER_SVC } from '../users/user-svc.token.js';
import { COMMUNITY_SVC } from './community-svc.token.js';
import { withNames } from './names.js';

type Author = { id: string; role: string; isYou: boolean };
type Summary = { author: Author };
type Reply = { author: Author };
type Thread = Summary & { replies: Reply[] };

@Controller('api')
export class ThreadsController {
  constructor(
    @Inject(COMMUNITY_SVC) private readonly community: ServiceClient,
    @Inject(USER_SVC) private readonly users: ServiceClient,
    private readonly sessions: SessionService,
    private readonly rateLimit: RateLimitService,
  ) {}

  private async limit(sid: string, name: string, max: number, windowSec: number) {
    const userId = await this.sessions.userId(sid);
    await this.rateLimit.hit(`${name}:${userId}`, max, windowSec);
  }

  @Get('threads')
  async list(
    @Req() req: Request,
    @Query('kind') kind?: string,
    @Query('courseCode') courseCode?: string,
    @Query('cursor') cursor?: string,
  ) {
    const sid = requireSessionId(req);
    const page = await this.community.call<{ items: Summary[]; nextCursor: string | null }>(
      sid,
      'GET',
      `/threads${qs({ kind, courseCode, cursor })}`,
    );
    return { ...page, items: await withNames(this.users, sid, page.items) };
  }

  @Post('threads')
  async create(@Req() req: Request, @Body() body: unknown) {
    const sid = requireSessionId(req);
    await this.limit(sid, 'thread:hour', 20, 3600);
    const t = await this.community.call<Summary>(sid, 'POST', '/threads', pick(body, ['kind', 'courseCode', 'title', 'body']));
    return (await withNames(this.users, sid, [t]))[0];
  }

  @Get('threads/:id')
  async get(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    const sid = requireSessionId(req);
    const t = await this.community.call<Thread>(sid, 'GET', `/threads/${id}`);
    // One name lookup for the thread and all its replies.
    const named = await withNames(this.users, sid, [t, ...t.replies]);
    return { ...named[0], replies: named.slice(1) };
  }

  @Delete('threads/:id')
  @HttpCode(204)
  remove(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.community.call(requireSessionId(req), 'DELETE', `/threads/${id}`);
  }

  @Post('threads/:id/replies')
  async reply(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const sid = requireSessionId(req);
    await this.limit(sid, 'reply:hour', 60, 3600);
    const r = await this.community.call<Reply>(sid, 'POST', `/threads/${id}/replies`, pick(body, ['body']));
    return (await withNames(this.users, sid, [r]))[0];
  }

  @Patch('replies/:id')
  async editReply(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const sid = requireSessionId(req);
    const r = await this.community.call<Reply>(sid, 'PATCH', `/replies/${id}`, pick(body, ['body']));
    return (await withNames(this.users, sid, [r]))[0];
  }

  @Delete('replies/:id')
  @HttpCode(204)
  removeReply(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.community.call(requireSessionId(req), 'DELETE', `/replies/${id}`);
  }
}
