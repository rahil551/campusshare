import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request } from 'express';

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
  collegeId: string; // new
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
      req.user = {
        userId: payload.sub as string,
        email: payload.email as string,
        role: payload.role as string,
        collegeId: payload.collegeId as string, // new
      };
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }
}