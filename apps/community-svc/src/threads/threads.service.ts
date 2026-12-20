import {ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isTeacher, type AuthUser } from '../auth/jwt.guard.js';
import type { CreateThreadDto, ListThreadsQuery } from './threads.dto.js';

const PAGE = 20;

// Who may delete a post: its author; an admin (anything); faculty/staff (students' posts only).
function canModerate(user: AuthUser, authorId: string, authorRole: string): boolean {
  if (authorId === user.id) return true;
  if (user.role === 'ADMIN') return true;
  return isTeacher(user) && authorRole === 'STUDENT';
}

type Author = { id: string; role: string; isYou: boolean };
const author = (id: string, role: string, user: AuthUser): Author => ({ id, role, isYou: id === user.id });

type ThreadRow = {
  id: string;
  kind: string;
  courseCode: string | null;
  title: string;
  body: string;
  authorId: string;
  authorRole: string;
  createdAt: Date;
  lastActivityAt: Date;
};

type ReplyRow = {
  id: string;
  body: string;
  authorId: string;
  authorRole: string;
  createdAt: Date;
  editedAt: Date | null;
};

function summary(t: ThreadRow & { _count: { replies: number } }, user: AuthUser) {
  return {
    id: t.id,
    kind: t.kind,
    courseCode: t.courseCode,
    title: t.title,
    excerpt: t.body.length > 160 ? `${t.body.slice(0, 157)}…` : t.body,
    author: author(t.authorId, t.authorRole, user),
    createdAt: t.createdAt.toISOString(),
    lastActivityAt: t.lastActivityAt.toISOString(),
    replyCount: t._count.replies,
  };
}

function reply(r: ReplyRow, user: AuthUser) {
  return {
    id: r.id,
    body: r.body,
    author: author(r.authorId, r.authorRole, user),
    createdAt: r.createdAt.toISOString(),
    editedAt: r.editedAt?.toISOString() ?? null,
    canEdit: r.authorId === user.id,
    canDelete: canModerate(user, r.authorId, r.authorRole),
  };
}

@Injectable()
export class ThreadsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser, q: ListThreadsQuery) {
    const rows = await this.prisma.thread.findMany({
      where: {
        collegeId: user.collegeId,
        ...(q.kind ? { kind: q.kind } : {}),
        ...(q.courseCode ? { courseCode: q.courseCode.toUpperCase() } : {}),
      },
      // Announcements first (enum order), then most recently active.
      orderBy: [{ kind: 'desc' }, { lastActivityAt: 'desc' }, { id: 'desc' }],
      take: PAGE + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      include: { _count: { select: { replies: true } } },
    });
    const items = rows.slice(0, PAGE);
    return {
      items: items.map((t) => summary(t, user)),
      nextCursor: rows.length > PAGE ? items[items.length - 1].id : null,
    };
  }

  async create(user: AuthUser, dto: CreateThreadDto) {
    if (dto.kind === 'ANNOUNCEMENT' && !isTeacher(user)) {
      throw new ForbiddenException('Only faculty can post announcements');
    }
    const t = await this.prisma.thread.create({
      data: {
        collegeId: user.collegeId,
        kind: dto.kind,
        courseCode: dto.courseCode?.toUpperCase() || null,
        title: dto.title.trim(),
        body: dto.body.trim(),
        authorId: user.id,
        authorRole: user.role,
      },
      include: { _count: { select: { replies: true } } },
    });
    // TODO (notification-svc): publish announcement.created for ANNOUNCEMENT
    return summary(t, user);
  }

  private async findThread(user: AuthUser, id: string) {
    const t = await this.prisma.thread.findFirst({ where: { id, collegeId: user.collegeId } });
    if (!t) throw new NotFoundException('Thread not found');
    return t;
  }

  async get(user: AuthUser, id: string) {
    const t = await this.prisma.thread.findFirst({
      where: { id, collegeId: user.collegeId },
      include: { replies: { orderBy: { createdAt: 'asc' } }, _count: { select: { replies: true } } },
    });
    if (!t) throw new NotFoundException('Thread not found');
    return {
      ...summary(t, user),
      body: t.body,
      replies: t.replies.map((r) => reply(r, user)),
      canDelete: canModerate(user, t.authorId, t.authorRole),
    };
  }

  async remove(user: AuthUser, id: string) {
    const t = await this.findThread(user, id);
    if (!canModerate(user, t.authorId, t.authorRole)) throw new ForbiddenException();
    await this.prisma.thread.delete({ where: { id: t.id } });
  }

  async addReply(user: AuthUser, threadId: string, body: string) {
    const t = await this.findThread(user, threadId);
    const [r] = await this.prisma.$transaction([
      this.prisma.reply.create({
        data: { threadId: t.id, body: body.trim(), authorId: user.id, authorRole: user.role },
      }),
      this.prisma.thread.update({ where: { id: t.id }, data: { lastActivityAt: new Date() } }),
    ]);
    // TODO (notification-svc): publish reply.created when t.authorId !== user.id
    return reply(r, user);
  }

  private async findReply(user: AuthUser, id: string) {
    const r = await this.prisma.reply.findFirst({ where: { id, thread: { collegeId: user.collegeId } } });
    if (!r) throw new NotFoundException('Reply not found');
    return r;
  }

  async editReply(user: AuthUser, id: string, body: string) {
    const r = await this.findReply(user, id);
    if (r.authorId !== user.id) throw new ForbiddenException('Only the author can edit a reply');
    const updated = await this.prisma.reply.update({
      where: { id: r.id },
      data: { body: body.trim(), editedAt: new Date() },
    });
    return reply(updated, user);
  }

  async removeReply(user: AuthUser, id: string) {
    const r = await this.findReply(user, id);
        if (!canModerate(user, r.authorId, r.authorRole)) throw new ForbiddenException();
    await this.prisma.reply.delete({ where: { id: r.id } });
  }
}
