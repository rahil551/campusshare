import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ValkeyModule } from './valkey/valkey.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ValkeyModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}