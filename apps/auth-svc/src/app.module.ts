import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import {KeysModule} from './keys/keys.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import {TokensModule} from './tokens/tokens.module.js';
import { RolesModule } from './roles/roles.module.js';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, KeysModule, TokensModule , RolesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}