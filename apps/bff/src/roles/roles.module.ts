import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { ServiceClient } from '../common/service-client.js';
import { AUTH_SVC } from './auth-svc.token.js';
import { AdminRequestsController, RoleRequestsController } from './role-requests.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [RoleRequestsController, AdminRequestsController],
  providers: [
    RateLimitService,
    {
      provide: AUTH_SVC,
      inject: [ConfigService, SessionService],
      useFactory: (config: ConfigService, sessions: SessionService) =>
        new ServiceClient('auth-svc', config.getOrThrow<string>('AUTH_URL'), sessions),
    },
  ],
})
export class RolesModule {}
