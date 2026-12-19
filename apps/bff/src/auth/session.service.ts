import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { decodeJwt } from 'jose';
import { ValkeyService } from '../valkey/valkey.service.js';
import { AuthClient, TokenPair } from './auth.client.js';

const SESSION_TTL_S = 30 * 24 * 60 * 60;

@Injectable()
export class SessionService {
  constructor(
    private readonly valkey: ValkeyService,
    private readonly auth: AuthClient,
  ) {}

  async create(pair: TokenPair): Promise<string> {
    const id = randomBytes(32).toString('base64url');
    await this.save(id, pair);
    return id;
  }

  async destroy(id: string): Promise<TokenPair | null> {
    const session = await this.load(id);
    await this.valkey.del(this.key(id));
    return session;
  }
    async userId(id: string): Promise<string> {
    const { sub } = decodeJwt(await this.getAccessToken(id));
    if (typeof sub !== 'string') throw new UnauthorizedException();
    return sub;
  }

  /** Returns a valid access token. force = refresh even if the token looks fresh. */
  async getAccessToken(id: string, force = false): Promise<string> {
    const session = await this.load(id);
    if (!session) throw new UnauthorizedException();
    if (!force && !this.expiresSoon(session.accessToken)) return session.accessToken;

    // Only one request may refresh at a time: refresh tokens are single-use.
    const lockKey = `lock:${this.key(id)}`;
    const gotLock = await this.valkey.set(lockKey, '1', 'PX', 5000, 'NX');
    if (!gotLock) return this.waitForRefresh(id, session.accessToken);

    try {
      const pair = await this.auth.refresh(session.refreshToken);
      await this.save(id, pair);
      return pair.accessToken;
    } catch {
      await this.valkey.del(this.key(id));
      throw new UnauthorizedException();
    } finally {
      await this.valkey.del(lockKey);
    }
  }

  private async waitForRefresh(id: string, oldToken: string): Promise<string> {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const s = await this.load(id);
      if (!s) break;
      if (s.accessToken !== oldToken && !this.expiresSoon(s.accessToken)) return s.accessToken;
    }
    throw new UnauthorizedException();
  }

  private expiresSoon(token: string): boolean {
    const { exp } = decodeJwt(token);
    return !exp || exp * 1000 - Date.now() < 60_000;
  }

  private key(id: string) {
    return `sess:${id}`;
  }

  private async save(id: string, pair: TokenPair) {
    await this.valkey.set(this.key(id), JSON.stringify(pair), 'EX', SESSION_TTL_S);
  }

  private async load(id: string): Promise<TokenPair | null> {
    const raw = await this.valkey.get(this.key(id));
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  }
}