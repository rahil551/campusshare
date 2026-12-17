import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { TokensService } from './tokens.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly tokens: TokensService) {}

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() body: { refreshToken: string }) {
    return this.tokens.rotate(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Body() body: { refreshToken: string }) {
    await this.tokens.revoke(body.refreshToken);
    return { ok: true };
  }
}