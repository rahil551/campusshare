import { Body, Controller, Get, Inject, Put, Req } from '@nestjs/common';
import type { Request } from 'express';
import { requireSessionId } from '../auth/session-id.js';
import { pick, type ServiceClient } from '../common/service-client.js';
import { USER_SVC } from './user-svc.token.js';

const PROFILE_FIELDS = ['displayName', 'department', 'programme', 'semester', 'designation', 'courses'] as const;

@Controller('api/profile')
export class ProfileController {
  constructor(@Inject(USER_SVC) private readonly users: ServiceClient) {}

  @Get('me')
  me(@Req() req: Request) {
    return this.users.call(requireSessionId(req), 'GET', '/profiles/me');
  }

  @Put('me')
  update(@Req() req: Request, @Body() body: unknown) {
    return this.users.call(requireSessionId(req), 'PUT', '/profiles/me', pick(body, PROFILE_FIELDS));
  }
}
