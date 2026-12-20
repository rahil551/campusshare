import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isTeacher, type AuthUser } from '../auth/jwt.guard.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { REACTIONS, type CreateAchievementDto, type ListAchievementsQuery, type ReactionKind } from './achievements.dto.js';

const PAGE = 20;
const KINDS = Object.keys(REACTIONS) as ReactionKind[];

const include = {
    author: { select: { accountId: true, displayName: true, department: true } },
  reactions: { select: { accountId: true, kind: true } },
} as const;

type Row = {
  id: string;
  category: string;
  title: string;
  detail: string | null;
  achievedOn: Date;
  createdAt: Date;
    author: { accountId: string; displayName: string; department: string };
  reactions: { accountId: string; kind: string }[];
};

function toDto(a: Row, userId: string) {
  const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<ReactionKind, number>;
  const mine = Object.fromEntries(KINDS.map((k) => [k, false])) as Record<ReactionKind, boolean>;
  for (const r of a.reactions) {
    counts[r.kind as ReactionKind] += 1;
    if (r.accountId === userId) mine[r.kind as ReactionKind] = true;
  }
  return {
    id: a.id,
    category: a.category,
    title: a.title,
    detail: a.detail,
    achievedOn: a.achievedOn.toISOString().slice(0, 10),
    createdAt: a.createdAt.toISOString(),
        author: { id: a.author.accountId, name: a.author.displayName, branch: a.author.department || null },
    hasProof: false,
    counts,
    mine,
  };
}

@Injectable()
export class AchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfilesService,
  ) {}

  async list(user: AuthUser, q: ListAchievementsQuery) {
    const rows = await this.prisma.achievement.findMany({
      where: { collegeId: user.collegeId, ...(q.category ? { category: q.category } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      include,
    });
    const hasMore = rows.length > PAGE;
    const items = rows.slice(0, PAGE);
    return {
      items: items.map((a) => toDto(a, user.id)),
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }

  async create(user: AuthUser, dto: CreateAchievementDto) {
    const achievedOn = new Date(`${dto.achievedOn}T00:00:00Z`);
    if (Number.isNaN(achievedOn.getTime())) throw new BadRequestException('achievedOn is not a real date');
    // +1 day of slack so IST "today" is never rejected.
    if (achievedOn.getTime() > Date.now() + 86_400_000) {
      throw new BadRequestException('achievedOn cannot be in the future');
    }
    await this.profiles.ensure(user);
    const a = await this.prisma.achievement.create({
      data: {
        collegeId: user.collegeId,
        authorId: user.id,
        category: dto.category,
        title: dto.title.trim(),
        detail: dto.detail?.trim() || null,
        achievedOn,
      },
      include,
    });
    return toDto(a, user.id);
  }

  private async find(user: AuthUser, id: string) {
    const a = await this.prisma.achievement.findFirst({ where: { id, collegeId: user.collegeId }, include });
    if (!a) throw new NotFoundException('Achievement not found');
    return a;
  }

  async remove(user: AuthUser, id: string) {
    const a = await this.find(user, id);
    if (a.author.accountId !== user.id && !isTeacher(user)) throw new ForbiddenException();
    await this.prisma.achievement.delete({ where: { id: a.id } });
  }

  async react(user: AuthUser, id: string, kind: ReactionKind) {
    const a = await this.find(user, id);
    await this.prisma.reaction.createMany({
      data: [{ achievementId: a.id, accountId: user.id, kind }],
      skipDuplicates: true,
    });
    // TODO (notification-svc): publish achievement.reacted when a.author.accountId !== user.id
    return toDto(await this.find(user, id), user.id);
  }

  async unreact(user: AuthUser, id: string, kind: ReactionKind) {
    const a = await this.find(user, id);
    await this.prisma.reaction.deleteMany({ where: { achievementId: a.id, accountId: user.id, kind } });
    return toDto(await this.find(user, id), user.id);
  }
}
