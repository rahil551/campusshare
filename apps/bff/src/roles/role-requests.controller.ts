import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { qs, type ServiceClient } from '../common/service-client.js';
import { AUTH_SVC } from './auth-svc.token.js';

type UploadedImage = { buffer: Buffer; mimetype: string; size: number };
const MAX_BYTES = 2 * 1024 * 1024;

// A student asks to become faculty (multipart: idCard file + designation + department).
@Controller('api/role-requests')
export class RoleRequestsController {
  constructor(
    @Inject(AUTH_SVC) private readonly auth: ServiceClient,
    private readonly sessions: SessionService,
    private readonly rateLimit: RateLimitService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('idCard', { limits: { fileSize: MAX_BYTES, files: 1, fields: 5 } }))
  async create(
    @Req() req: Request,
    @UploadedFile() file: UploadedImage | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    const sid = requireSessionId(req);
    if (!file) throw new BadRequestException('Attach a photo of your ID card');
    if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
      throw new BadRequestException('The ID card must be a JPEG or PNG image');
    }
    const userId = await this.sessions.userId(sid);
    await this.rateLimit.hit(`role-request:day:${userId}`, 3, 86_400);
    return this.auth.call(sid, 'POST', '/role-requests', {
      designation: body.designation,
      department: body.department,
      imageType: file.mimetype,
      imageBase64: file.buffer.toString('base64'),
    });
  }

  @Get('mine')
  mine(@Req() req: Request) {
    return this.auth.call(requireSessionId(req), 'GET', '/role-requests/mine');
  }
}

// College admins review requests. auth-svc checks the ADMIN role.
@Controller('api/admin/role-requests')
export class AdminRequestsController {
  constructor(@Inject(AUTH_SVC) private readonly auth: ServiceClient) {}

  @Get()
  list(@Req() req: Request, @Query('status') status?: string) {
    return this.auth.call(requireSessionId(req), 'GET', `/role-requests${qs({ status })}`);
  }

  @Get(':id/image')
  image(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.auth.call(requireSessionId(req), 'GET', `/role-requests/${id}/image`);
  }

  @Post(':id/approve')
  @HttpCode(204)
  approve(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, unknown>) {
    return this.auth.call(requireSessionId(req), 'POST', `/role-requests/${id}/approve`, { note: body?.note });
  }

  @Post(':id/reject')
  @HttpCode(204)
  reject(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, unknown>) {
    return this.auth.call(requireSessionId(req), 'POST', `/role-requests/${id}/reject`, { note: body?.note });
  }
}
