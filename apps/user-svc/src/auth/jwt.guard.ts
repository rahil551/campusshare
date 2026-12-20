import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export const ROLES = ['STUDENT', 'STAFF', 'FACULTY', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];
export type AuthUser = { id: string; email: string; role: Role; collegeId: string };

export const isTeacher = (u: AuthUser) => u.role !== 'STUDENT';

@Injectable()
export class JwtGuard implements CanActivate {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(config: ConfigService) {
    this.jwks = createRemoteJWKSet(new URL(config.getOrThrow<string>('AUTH_JWKS_URL')));
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header = req.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) throw new UnauthorizedException();
    try {
      const { payload } = await jwtVerify(header.slice(7), this.jwks, {
        issuer: 'campusshare-auth',
        audience: 'campusshare',
        algorithms: ['RS256'],
      });
      const { sub, email, role, collegeId } = payload as Record<string, unknown>;
      // Never let collegeId be undefined: Prisma would silently drop the filter.
      if (
        typeof sub !== 'string' ||
        typeof email !== 'string' ||
        typeof collegeId !== 'string' ||
        collegeId.length === 0 ||
        !ROLES.includes(role as Role)
      ) {
        throw new Error('bad claims');
      }
      req.user = { id: sub, email, role: role as Role, collegeId } satisfies AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
