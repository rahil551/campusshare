import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service.js';
import { EmailCodeService } from './email-code.service.js';
import { GoogleVerifier } from './google-verifier.service.js';
import { TokensService } from './tokens.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly tokens: TokensService,
    private readonly accounts: AccountsService,
    private readonly google: GoogleVerifier,
    private readonly emailCodes: EmailCodeService,
  ) {}

  @Post('google')
  @HttpCode(200)
  async googleLogin(@Body() body: { idToken?: unknown }) {
    const g = await this.google.verify(body?.idToken);
    const account = await this.accounts.signIn({ provider: 'google', providerSub: g.sub, email: g.email });
    return this.tokens.issuePair(account);
  }

  @Post('email/start')
  @HttpCode(204)
  async emailStart(@Body() body: { email?: unknown }) {
    await this.emailCodes.start(body?.email);
  }

  @Post('email/verify')
  @HttpCode(200)
  async emailVerify(@Body() body: { email?: unknown; code?: unknown }) {
    const email = await this.emailCodes.verify(body?.email, body?.code);
    const account = await this.accounts.signIn({ provider: 'email', providerSub: email, email });
    return this.tokens.issuePair(account);
  }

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