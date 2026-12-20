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
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { FileSvcClient } from './file-svc.client.js';

const CREATE_FIELDS = [
  'title',
  'subject',
  'courseCode',
  'university',
  'year',
  'originalName',
  'sizeBytes',
  'mimeType',
  'visibility',
  'type',
  'audienceProgrammes',
  'audienceYear',
] as const;

const UPDATE_FIELDS = [
  'title',
  'subject',
  'courseCode',
  'year',
  'type',
  'visibility',
  'audienceProgrammes',
  'audienceYear',
] as const;
const PUBLIC_QUERY = ['courseCode', 'subject', 'year', 'type'] as const;
const CRUNCH_QUERY = ['courseCode'] as const;

/** Copy only the allowed fields, so nothing else from the browser reaches file-svc. */
function pick(body: unknown, keys: readonly string[]) {
  const src = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (src[k] !== undefined) out[k] = src[k];
  return out;
}

/** Build ?a=1&b=2 from allowed keys only, skipping empty values. */
function qs(query: Record<string, unknown>, keys: readonly string[]) {
  const params = new URLSearchParams();
  for (const k of keys) {
    const v = query[k];
    if (typeof v === 'string' && v.trim() !== '') params.set(k, v.trim());
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

@Controller('api/files')
export class FilesController {
  constructor(
    private readonly files: FileSvcClient,
    private readonly sessions: SessionService,
    private readonly limits: RateLimitService,
  ) {}

  // Fixed paths first, so "mine" is never mistaken for an :id
  @Get('mine')
  mine(@Req() req: Request) {
    return this.files.call(requireSessionId(req), 'GET', '/files/mine');
  }

  @Get('public')
  publicFiles(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.files.call(requireSessionId(req), 'GET', `/files/public${qs(query, PUBLIC_QUERY)}`);
  }

  @Get('crunch')
  crunch(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.files.call(requireSessionId(req), 'GET', `/files/crunch${qs(query, CRUNCH_QUERY)}`);
  }

  @Post()
  @HttpCode(201)
  async create(@Req() req: Request, @Body() body: unknown) {
    const sid = requireSessionId(req);
    const userId = await this.sessions.userId(sid);
    await this.limits.hit(`upload:hour:${userId}`, 20, 60 * 60); // 20 uploads per hour
    await this.limits.hit(`upload:day:${userId}`, 50, 24 * 60 * 60); // 50 uploads per day
    return this.files.call(sid, 'POST', '/files', pick(body, CREATE_FIELDS));
  
  }

  @Post(':id/complete')
  @HttpCode(200)
  complete(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.call(requireSessionId(req), 'POST', `/files/${id}/complete`);
  }

  @Get(':id/download')
  download(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.call(requireSessionId(req), 'GET', `/files/${id}/download`);
  }

  @Get(':id')
  getOne(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.files.call(requireSessionId(req), 'GET', `/files/${id}`);
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.files.call(requireSessionId(req), 'PATCH', `/files/${id}`, pick(body, UPDATE_FIELDS));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    await this.files.call(requireSessionId(req), 'DELETE', `/files/${id}`);
  }
}