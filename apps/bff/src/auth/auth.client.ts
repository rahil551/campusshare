import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type TokenPair = { accessToken: string; refreshToken: string };

export class AuthError extends Error {
  constructor(public readonly status: number) {
    super(`Auth service returned ${status}`);
  }
}

@Injectable()
export class AuthClient {
  constructor(private readonly config: ConfigService) {}

  google(idToken: string) {
    return this.post<TokenPair>('/auth/google', { idToken });
  }

  refresh(refreshToken: string) {
    return this.post<TokenPair>('/auth/refresh', { refreshToken });
  }

  async logout(refreshToken: string) {
    await this.post('/auth/logout', { refreshToken });
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.config.getOrThrow<string>('AUTH_URL')}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new AuthError(res.status);
    return (await res.json()) as T;
  }
}