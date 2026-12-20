import { Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { pick, qs, type ServiceClient } from '../common/service-client.js';
import { COMMUNITY_SVC } from './community-svc.token.js';

const FIELDS = ['kind', 'title', 'description', 'location', 'courseCode', 'startsAt', 'endsAt'] as const;
const UPDATE_FIELDS = FIELDS.filter((f) => f !== 'kind');

@Controller('api/events')
export class EventsController {
  constructor(
    @Inject(COMMUNITY_SVC) private readonly community: ServiceClient,
    private readonly sessions: SessionService,
    private readonly rateLimit: RateLimitService,
  ) {}

  @Get()
  list(@Req() req: Request, @Query('from') from?: string, @Query('to') to?: string) {
    return this.community.call(requireSessionId(req), 'GET', `/events${qs({ from, to })}`);
  }

  @Post()
  async create(@Req() req: Request, @Body() body: unknown) {
    const sid = requireSessionId(req);
    const userId = await this.sessions.userId(sid);
    await this.rateLimit.hit(`event:hour:${userId}`, 30, 3600);
    return this.community.call(sid, 'POST', '/events', pick(body, FIELDS));
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.community.call(requireSessionId(req), 'PATCH', `/events/${id}`, pick(body, UPDATE_FIELDS));
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.community.call(requireSessionId(req), 'DELETE', `/events/${id}`);
  }
}
