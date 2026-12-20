import { Module } from '@nestjs/common';
import { AccessGuard } from './access.guard.js';
import { RoleRequestsController } from './role-requests.controller.js';
import { RoleRequestsService } from './role-requests.service.js';

@Module({
  controllers: [RoleRequestsController],
  providers: [AccessGuard, RoleRequestsService],
})
export class RolesModule {}
