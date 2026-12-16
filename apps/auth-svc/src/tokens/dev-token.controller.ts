import { Body, Controller, NotFoundException, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { TokensService } from './tokens.service.js';

@Controller('dev')
export class DevTokenController {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
  ) {}

  @Post('token')
  async issue(@Body() body: { email: string }) {
    if (this.config.get('NODE_ENV') === 'production') {
      throw new NotFoundException();
    }

    const account = await this.prisma.account.upsert({
      where: { email: body.email },
      update: { lastLoginAt: new Date() },
      create: {
        email: body.email,
        provider: 'dev',
        providerSub: body.email,
        lastLoginAt: new Date(),
      },
    });

    return {
      accessToken: await this.tokens.issueAccessToken(account),
      refreshToken: await this.tokens.issueRefreshToken(account.id),
    };
  }
}