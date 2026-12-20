import { BadGatewayException, HttpException, Logger } from '@nestjs/common';
import type { SessionService } from '../auth/session.service.js';

// Calls a backend service with the session's access token.
// 401 -> refresh once and retry. 4xx -> passed through. 5xx / unreachable -> 502.
export class ServiceClient {
  private readonly log: Logger;

  constructor(
    name: string,
    private readonly baseUrl: string,
    private readonly sessions: SessionService,
  ) {
    this.log = new Logger(name);
  }

  async call<T>(sid: string, method: string, path: string, body?: unknown): Promise<T> {
    let res = await this.send(method, path, await this.sessions.getAccessToken(sid), body);
    if (res.status === 401) {
      res = await this.send(method, path, await this.sessions.getAccessToken(sid, true), body);
    }
    if (res.status === 204) return undefined as T;

    const data = await res.json().catch(() => undefined);
    if (res.status >= 500) {
      this.log.error(`${method} ${path.split('?')[0]} -> ${res.status}`);
      throw new BadGatewayException('Service unavailable. Please try again.');
    }
    if (!res.ok) throw new HttpException(data ?? { message: 'Request failed' }, res.status);
    return data as T;
  }

  private async send(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    try {
      return await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      this.log.error(`${method} ${path.split('?')[0]} -> unreachable`);
      throw new BadGatewayException('Service unavailable. Please try again.');
    }
  }
}

// Copies only the allowed keys from a request body.
export function pick(body: unknown, keys: readonly string[]): Record<string, unknown> {
  const src = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return Object.fromEntries(keys.filter((k) => k in src).map((k) => [k, src[k]]));
}

export function qs(params: Record<string, unknown>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === 'string' && v.trim() !== '') p.set(k, v.trim());
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}
