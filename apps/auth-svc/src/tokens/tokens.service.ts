import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { KeysService } from '../keys/keys.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_DAYS = 30;

type TokenAccount = { id: string; email: string; role: string; collegeId: string};

@Injectable()
export class TokensService {
  constructor(
    private readonly keys: KeysService,
    private readonly prisma: PrismaService,
  ) {}

  async issueAccessToken(account: TokenAccount): Promise<string> {
    return new SignJWT({ email: account.email, role: account.role, collegeId: account.collegeId })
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

  async issuePair(account: TokenAccount) {
    return {
      accessToken: await this.issueAccessToken(account),
      refreshToken: await this.issueRefreshToken(account.id),
    };
  }

  async rotate(rawToken: string) {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(rawToken) },
      include: { account: true },
    });

    if (!record) throw new UnauthorizedException();

    if (record.revokedAt) {
      // An already-used token came back: possible theft. End every session of this account.
      await this.prisma.refreshToken.updateMany({
        where: { accountId: record.accountId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException();
    }

    if (record.expiresAt < new Date()) throw new UnauthorizedException();

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    return this.issuePair(record.account);
  }

  async revoke(rawToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}