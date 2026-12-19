import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type TokenPair = { accessToken: string; refreshToken: string };

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    message = `Auth service returned ${status}`,
  ) {
    super(message);
  }
}

@Injectable()
export class AuthClient {
  constructor(private readonly config: ConfigService) {}

  google(idToken: string) {
    return this.post<TokenPair>('/auth/google', { idToken });
  }

  emailStart(email: unknown) {
    return this.post<void>('/auth/email/start', { email });
  }

  emailVerify(email: unknown, code: unknown) {
    return this.post<TokenPair>('/auth/email/verify', { email, code });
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
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      let message: string | undefined;
      try {
        const data = (await res.json()) as { message?: unknown };
        if (typeof data.message === 'string') message = data.message;
      } catch {
        /* no JSON body */
      }
      throw new AuthError(res.status, message);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}