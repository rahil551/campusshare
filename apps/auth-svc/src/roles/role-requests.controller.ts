import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { AccessGuard, type AuthUser } from './access.guard.js';
import { RoleRequestsService } from './role-requests.service.js';

const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);

@Controller('role-requests')
@UseGuards(AccessGuard)
export class RoleRequestsController {
  constructor(private readonly requests: RoleRequestsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>) {
    return this.requests.create(user, body ?? {});
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.requests.mine(user);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.requests.list(user, status);
  }

  @Get(':id/image')
  image(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.image(user, id);
  }

  @Post(':id/approve')
  @HttpCode(204)
  approve(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, unknown>) {
    return this.requests.review(user, id, true, body?.note);
  }

  @Post(':id/reject')
  @HttpCode(204)
  reject(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, unknown>) {
    return this.requests.review(user, id, false, body?.note);
  }
}
