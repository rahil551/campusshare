import { Body, Controller, NotFoundException, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccountsService } from '../accounts/accounts.service.js';
import { TokensService } from './tokens.service.js';

@Controller('dev')
export class DevTokenController {
  constructor(
    private readonly config: ConfigService,
    private readonly accounts: AccountsService,
    private readonly tokens: TokensService,
  ) {}

  @Post('token')
  async issue(@Body() body: { email: string }) {
    if (this.config.get('NODE_ENV') === 'production') {
      throw new NotFoundException();
    }

    const account = await this.accounts.signIn({
      provider: 'dev',
      providerSub: body.email.trim().toLowerCase(),
      email: body.email,
    });

    return this.tokens.issuePair(account);
  }
}