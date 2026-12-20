import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { pick, qs, type ServiceClient } from '../common/service-client.js';
import { USER_SVC } from './user-svc.token.js';

const CREATE_FIELDS = ['category', 'title', 'detail', 'achievedOn'] as const;
const KINDS = new Set(['LOVE', 'FIRE', 'STAR', 'CHEER']);

function kindOf(kind: string): string {
  if (!KINDS.has(kind)) throw new BadRequestException('Unknown reaction');
  return kind;
}

@Controller('api/achievements')
export class AchievementsController {
  constructor(
    @Inject(USER_SVC) private readonly users: ServiceClient,
    private readonly sessions: SessionService,
    private readonly rateLimit: RateLimitService,
  ) {}

  @Get()
  list(@Req() req: Request, @Query('cursor') cursor?: string, @Query('category') category?: string) {
    return this.users.call(requireSessionId(req), 'GET', `/achievements${qs({ cursor, category })}`);
  }

  @Post()
  async create(@Req() req: Request, @Body() body: unknown) {
    const sid = requireSessionId(req);
    const userId = await this.sessions.userId(sid);
    await this.rateLimit.hit(`achievement:day:${userId}`, 10, 86_400);
    return this.users.call(sid, 'POST', '/achievements', pick(body, CREATE_FIELDS));
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.users.call(requireSessionId(req), 'DELETE', `/achievements/${id}`);
  }

  @Put(':id/reactions/:kind')
  react(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Param('kind') kind: string) {
    return this.users.call(requireSessionId(req), 'PUT', `/achievements/${id}/reactions/${kindOf(kind)}`);
  }

  @Delete(':id/reactions/:kind')
  unreact(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Param('kind') kind: string) {
    return this.users.call(requireSessionId(req), 'DELETE', `/achievements/${id}/reactions/${kindOf(kind)}`);
  }
}
