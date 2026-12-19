import { Module } from '@nestjs/common';
import { KeysModule } from '../keys/keys.module.js';
import { DevTokenController } from './dev-token.controller.js';
import { TokensService } from './tokens.service.js';
import { AuthController } from './auth.controller.js';
import { AccountsModule } from '../accounts/accounts.module.js';
import { GoogleVerifier } from './google-verifier.service.js';
@Module({
  imports: [KeysModule, AccountsModule],
  controllers: [DevTokenController,AuthController],
  providers: [TokensService, GoogleVerifier],
  exports: [TokensService],
})
export class TokensModule {}