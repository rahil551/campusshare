import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module.js';
import { SessionService } from '../auth/session.service.js';
import { RateLimitService } from '../common/rate-limit.service.js';
import { ServiceClient } from '../common/service-client.js';
import { ProfileController } from './profile.controller.js';
import { AchievementsController } from './achievements.controller.js';

import { USER_SVC } from './user-svc.token.js';

@Module({
  imports: [AuthModule],
  controllers: [ProfileController, AchievementsController],
  providers: [
    RateLimitService,
    {
      provide: USER_SVC,
      inject: [ConfigService, SessionService],
      useFactory: (config: ConfigService, sessions: SessionService) =>
        new ServiceClient('user-svc', config.getOrThrow<string>('USER_SVC_URL'), sessions),
    },
  ],
  exports: [USER_SVC],
})
export class UsersModule {}
