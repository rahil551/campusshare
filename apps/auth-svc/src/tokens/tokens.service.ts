import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { KeysService } from '../keys/keys.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_DAYS = 30;

type TokenAccount = { id: string; email: string; role: string };

@Injectable()
export class TokensService {
  constructor(
    private readonly keys: KeysService,
    private readonly prisma: PrismaService,
  ) {}

  async issueAccessToken(account: TokenAccount): Promise<string> {
    return new SignJWT({ email: account.email, role: account.role })
      .setProtectedHeader({ alg: 'RS256', kid: this.keys.kid })
      .setSubject(account.id)
      .setIssuer('campusshare-auth')
      .setAudience('campusshare')
      .setIssuedAt()
      .setExpirationTime(ACCESS_TOKEN_TTL)
      .sign(this.keys.getSigningKey());
  }

  async issueRefreshToken(accountId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { tokenHash: this.hash(token), accountId, expiresAt },
    });

    return token;
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}