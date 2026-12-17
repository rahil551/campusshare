import { Module } from '@nestjs/common';
import { KeysModule } from '../keys/keys.module.js';
import { DevTokenController } from './dev-token.controller.js';
import { TokensService } from './tokens.service.js';
import { AuthController } from './auth.controller.js';

@Module({
  imports: [KeysModule],
  controllers: [DevTokenController,AuthController],
  providers: [TokensService],
  exports: [TokensService],
})
export class TokensModule {}