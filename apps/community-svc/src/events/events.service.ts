import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isTeacher, type AuthUser } from '../auth/jwt.guard.js';
import type { CreateEventDto, ListEventsQuery, UpdateEventDto } from './events.dto.js';

const DAY = 86_400_000;
const MAX_RANGE_DAYS = 62;
const MAX_EVENT_DAYS = 14;

type EventRow = {
  id: string;
  kind: string;
  ownerId: string;
  title: string;
  description: string | null;
  location: string | null;
  courseCode: string | null;
  startsAt: Date;
  endsAt: Date;
};

// An official event can be changed by whoever created it, or an admin.
const canEdit = (e: EventRow, user: AuthUser) => e.ownerId === user.id || (e.kind === 'OFFICIAL' && user.role === 'ADMIN');

function toDto(e: EventRow, user: AuthUser) {
  return {
    id: e.id,
    kind: e.kind,
    title: e.title,
    description: e.description,
    location: e.location,
    courseCode: e.courseCode,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    isMine: e.ownerId === user.id,
    canEdit: canEdit(e, user),
  };
}

function checkTimes(startsAt: Date, endsAt: Date) {
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) throw new BadRequestException('Invalid date');
  if (endsAt <= startsAt) throw new BadRequestException('The event must end after it starts');
  if (endsAt.getTime() - startsAt.getTime() > MAX_EVENT_DAYS * DAY) {
    throw new BadRequestException(`An event can last at most ${MAX_EVENT_DAYS} days`);
  }
}

const clean = (s?: string) => (s?.trim() ? s.trim() : null);

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  // Official events of my college + my own personal events, overlapping [from, to).
  async list(user: AuthUser, q: ListEventsQuery) {
    const from = new Date(q.from);
    const to = new Date(q.to);
    if (to <= from || to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY) {
      throw new BadRequestException(`Ask for at most ${MAX_RANGE_DAYS} days at a time`);
    }
    const rows = await this.prisma.event.findMany({
      where: {
        collegeId: user.collegeId,
        startsAt: { lt: to },
        endsAt: { gt: from },
        OR: [{ kind: 'OFFICIAL' }, { kind: 'PERSONAL', ownerId: user.id }],
      },
      orderBy: { startsAt: 'asc' },
      take: 500,
    });
    return rows.map((e) => toDto(e, user));
  }

  async create(user: AuthUser, dto: CreateEventDto) {
    if (dto.kind === 'OFFICIAL' && !isTeacher(user)) {
      throw new ForbiddenException('Only faculty can add official events');
    }
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    checkTimes(startsAt, endsAt);
    const e = await this.prisma.event.create({
      data: {
        collegeId: user.collegeId,
        kind: dto.kind,
        ownerId: user.id,
        title: dto.title.trim(),
        description: clean(dto.description),
        location: clean(dto.location),
        courseCode: dto.courseCode?.trim().toUpperCase() || null,
        startsAt,
        endsAt,
      },
    });
    // TODO (notification-svc): publish event.created for OFFICIAL
    return toDto(e, user);
  }

  private async findEditable(user: AuthUser, id: string) {
    const e = await this.prisma.event.findFirst({
      where: {
        id,
        collegeId: user.collegeId,
        OR: [{ kind: 'OFFICIAL' }, { kind: 'PERSONAL', ownerId: user.id }],
      },
    });
    if (!e) throw new NotFoundException('Event not found');
    if (!canEdit(e, user)) throw new ForbiddenException();
    return e;
  }

  async update(user: AuthUser, id: string, dto: UpdateEventDto) {
    const e = await this.findEditable(user, id);
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : e.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : e.endsAt;
    checkTimes(startsAt, endsAt);
    const updated = await this.prisma.event.update({
      where: { id: e.id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: clean(dto.description) } : {}),
        ...(dto.location !== undefined ? { location: clean(dto.location) } : {}),
        ...(dto.courseCode !== undefined ? { courseCode: dto.courseCode.trim().toUpperCase() || null } : {}),
        startsAt,
        endsAt,
        // A moved event gets a fresh reminder.
        ...(dto.startsAt ? { remindedAt: null } : {}),
      },
    });
    return toDto(updated, user);
  }

  async remove(user: AuthUser, id: string) {
    const e = await this.findEditable(user, id);
    await this.prisma.event.delete({ where: { id: e.id } });
  }
}
