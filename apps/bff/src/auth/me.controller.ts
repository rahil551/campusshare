import { Controller, Get, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { decodeJwt } from 'jose';
import { SESSION_COOKIE } from './cookies.js';
import { SessionService } from './session.service.js';

@Controller('api')
export class MeController {
  constructor(private readonly sessions: SessionService) {}

  @Get('me')
  async me(@Req() req: Request) {
    const sid = req.cookies?.[SESSION_COOKIE];
    if (!sid) throw new UnauthorizedException();
    const token = await this.sessions.getAccessToken(sid);
    const claims = decodeJwt(token);
    return { id: claims.sub, email: claims.email, role: claims.role, collegeId: claims.collegeId };
  }
}