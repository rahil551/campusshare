import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppService } from './app.service.js';
import { ValkeyService } from './valkey/valkey.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly config: ConfigService,
    private readonly valkey: ValkeyService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async getHealth() {
    const valkey = await this.valkey
      .ping()
      .then(() => 'up')
      .catch(() => 'down');

    const auth = await fetch(`${this.config.getOrThrow<string>('AUTH_URL')}/health`, {
      signal: AbortSignal.timeout(2000),
    })
      .then((res) => (res.ok ? 'up' : 'down'))
      .catch(() => 'down');

    return { status: valkey === 'up' && auth === 'up' ? 'OK' : 'DEGRADED', valkey, auth };
  }
}