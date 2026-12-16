import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import {KeysModule} from './keys/keys.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import {TokensModule} from './tokens/tokens.module.js';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, KeysModule, TokensModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}