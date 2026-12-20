import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { ServiceClient } from '../common/service-client.js';
import { UsersModule } from '../users/users.module.js';
import { COMMUNITY_SVC } from './community-svc.token.js';
import { ThreadsController } from './threads.controller.js';
import { EventsController } from './events.controller.js';

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [ThreadsController, EventsController],
  providers: [
    RateLimitService,
    {
      provide: COMMUNITY_SVC,
      inject: [ConfigService, SessionService],
      useFactory: (config: ConfigService, sessions: SessionService) =>
        new ServiceClient('community-svc', config.getOrThrow<string>('COMMUNITY_SVC_URL'), sessions),
    },
  ],
})
export class CommunityModule {}
