import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SESSION_COOKIE } from './cookies.js';

export function requireSessionId(req: Request): string {
  const sid = req.cookies?.[SESSION_COOKIE];
  if (typeof sid !== 'string' || sid.length === 0) throw new UnauthorizedException();
  return sid;
}