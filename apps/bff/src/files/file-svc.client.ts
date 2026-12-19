import {
  BadGatewayException,
  HttpException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SessionService } from '../auth/session.service.js';

@Injectable()
export class FileSvcClient {
  private readonly base: string;
  private readonly logger = new Logger('FileSvc');

  constructor(
    config: ConfigService,
    private readonly sessions: SessionService,
  ) {
    this.base = config.getOrThrow<string>('FILE_SVC_URL');
  }

  async call<T>(sid: string, method: string, path: string, body?: unknown): Promise<T> {
    let token = await this.sessions.getAccessToken(sid);
    let res = await this.send(token, method, path, body);

    if (res.status === 401) {
      token = await this.sessions.getAccessToken(sid, true);
      res = await this.send(token, method, path, body);
      if (res.status === 401) throw new UnauthorizedException();
    }

    if (res.status === 204) return undefined as T;

    const data = await this.readJson(res);
    if (res.status >= 500) {
      this.logger.error(`${method} ${path.split('?')[0]} returned ${res.status}`);
      throw new BadGatewayException('The file service is unavailable. Try again shortly.');
    }
    if (!res.ok) throw new HttpException(data ?? { statusCode: res.status }, res.status);
    return data as T;
  }

  private async send(token: string, method: string, path: string, body?: unknown) {
    try {
      return await fetch(`${this.base}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      this.logger.error(`${method} ${path.split('?')[0]}: file service unreachable`);
      throw new BadGatewayException('The file service is unavailable. Try again shortly.');
    }
  }

  private async readJson(res: Response): Promise<unknown> {
    const text = await res.text();
    if (!text) return undefined;
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}