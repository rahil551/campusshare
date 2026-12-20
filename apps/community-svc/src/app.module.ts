import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { AppController } from './app.controller.js';
import { JwtGuard } from './auth/jwt.guard.js';
import { ThreadsController } from './threads/threads.controller.js';
import { ThreadsService } from './threads/threads.service.js';
import { EventsController } from './events/events.controller.js';
import { EventsService } from './events/events.service.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  controllers: [AppController, ThreadsController, EventsController],
  providers: [JwtGuard, ThreadsService, EventsService],
})
export class AppModule {}
