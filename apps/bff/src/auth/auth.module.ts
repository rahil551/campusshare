import { Module } from '@nestjs/common';
import { RateLimitService } from '../common/rate-limit.service.js';
import { AuthClient } from './auth.client.js';
import { AuthController } from './auth.controller.js';
import { GoogleOidcService } from './google-oidc.service.js';
import { MeController } from './me.controller.js';
import { SessionService } from './session.service.js';

@Module({
  controllers: [AuthController, MeController],
  providers: [AuthClient, GoogleOidcService, SessionService, RateLimitService],
  exports: [SessionService, AuthClient],
})
export class AuthModule {}