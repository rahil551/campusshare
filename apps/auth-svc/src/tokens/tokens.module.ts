import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { KeysModule } from '../keys/keys.module.js';
import { AuthController } from './auth.controller.js';
import { DevTokenController } from './dev-token.controller.js';
import { EmailCodeService } from './email-code.service.js';
import { GoogleVerifier } from './google-verifier.service.js';
import { MailService } from './mail.service.js';
import { TokensService } from './tokens.service.js';

@Module({
  imports: [KeysModule, AccountsModule],
  controllers: [DevTokenController, AuthController],
  providers: [TokensService, GoogleVerifier, EmailCodeService, MailService],
  exports: [TokensService],
})
export class TokensModule {}