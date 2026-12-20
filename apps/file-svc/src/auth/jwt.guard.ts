import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request } from 'express';

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
  collegeId: string;
  // The verified access token, passed on to user-svc to read the viewer's profile.
  token: string;
}

@Injectable()
export class JwtGuard implements CanActivate {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(config: ConfigService) {
    this.jwks = createRemoteJWKSet(new URL(config.getOrThrow<string>('AUTH_JWKS_URL')));
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();

    try {
      const { payload } = await jwtVerify(token, this.jwks, {
        issuer: 'campusshare-auth',
        audience: 'campusshare',
        algorithms: ['RS256'],
      });
      const { sub, email, role, collegeId } = payload;
      if (
        typeof sub !== 'string' ||
        typeof email !== 'string' ||
        typeof role !== 'string' ||
        typeof collegeId !== 'string' ||
        collegeId.length === 0
      ) {
        throw new UnauthorizedException();
      }
      req.user = { userId: sub, email, role, collegeId, token };
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }
}
