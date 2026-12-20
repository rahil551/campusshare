import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard, type AuthUser } from '../auth/jwt.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CreateAchievementDto, ListAchievementsQuery, REACTIONS, type ReactionKind } from './achievements.dto.js';
import { AchievementsService } from './achievements.service.js';

@Controller('achievements')
@UseGuards(JwtGuard)
export class AchievementsController {
  constructor(private readonly achievements: AchievementsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: ListAchievementsQuery) {
    return this.achievements.list(user, q);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAchievementDto) {
    return this.achievements.create(user, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.achievements.remove(user, id);
  }

  @Put(':id/reactions/:kind')
  react(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind', new ParseEnumPipe(REACTIONS)) kind: ReactionKind,
  ) {
    return this.achievements.react(user, id, kind);
  }

  @Delete(':id/reactions/:kind')
  unreact(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind', new ParseEnumPipe(REACTIONS)) kind: ReactionKind,
  ) {
    return this.achievements.unreact(user, id, kind);
  }
}
