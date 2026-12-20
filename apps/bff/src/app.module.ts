import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { FilesModule } from './files/files.module.js';
import { ValkeyModule } from './valkey/valkey.module.js';
import { UsersModule } from './users/users.module.js';
import { RolesModule } from './roles/roles.module.js';
import {CommunityModule } from './community/community.module.js';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ValkeyModule, AuthModule, FilesModule, UsersModule , RolesModule, CommunityModule ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}