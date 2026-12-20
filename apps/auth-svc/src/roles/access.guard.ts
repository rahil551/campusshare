import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { importSPKI, jwtVerify } from 'jose';

export const ROLES = ['STUDENT', 'STAFF', 'FACULTY', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];
export type AuthUser = { id: string; email: string; role: Role; collegeId: string };

// Verifies auth-svc's own access tokens (for routes the BFF calls on a user's behalf).
@Injectable()
export class AccessGuard implements CanActivate {
  private key?: ReturnType<typeof importSPKI>;

  constructor(private readonly config: ConfigService) {}

  private publicKey() {
    this.key ??= readFile(this.config.getOrThrow<string>('JWT_PUBLIC_KEY_PATH'), 'utf8').then((pem) =>
      importSPKI(pem, 'RS256'),
    );
    return this.key;
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header = req.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) throw new UnauthorizedException();
    try {
      const { payload } = await jwtVerify(header.slice(7), await this.publicKey(), {
        issuer: 'campusshare-auth',
        audience: 'campusshare',
        algorithms: ['RS256'],
      });
      const { sub, email, role, collegeId } = payload as Record<string, unknown>;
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
