import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { EventsService } from '../events/events.service.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import {
  EXTENSIONS,
  type CreateFileInput,
  type CrunchQuery,
  type ListPublicQuery,
  type UpdateFileInput,
} from './files.schema.js';

const UPLOAD_URL_TTL_SECONDS = 600;
const DOWNLOAD_URL_TTL_SECONDS = 300;
const PAGE_SIZE = 50;
const CRUNCH_DAYS = 7;
const CRUNCH_SIZE = 10;

const FILE_FIELDS = {
  id: true,
  title: true,
  subject: true,
  courseCode: true,
  university: true,
  year: true,
  type: true,
  originalName: true,
  sizeBytes: true,
  mimeType: true,
  visibility: true,
  status: true,
  createdAt: true,
} as const;

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly events: EventsService,
  ) {}

  async create(user: AuthUser, input: CreateFileInput) {
    const objectKey = `${user.collegeId}/${user.userId}/${randomUUID()}${EXTENSIONS[input.mimeType]}`;
    const file = await this.prisma.file.create({
      data: { ...input, ownerId: user.userId, collegeId: user.collegeId, objectKey },
    });
    // Signing size and type means S3 rejects an upload that doesn't match what was declared.
    const uploadUrl = await getSignedUrl(
      this.storage.client,
      new PutObjectCommand({
        Bucket: this.storage.bucket,
        Key: objectKey,
        ContentType: input.mimeType,
        ContentLength: input.sizeBytes,
      }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS, signableHeaders: new Set(['content-type', 'content-length']) },
    );
    return { id: file.id, uploadUrl };
  }

  async complete(user: AuthUser, id: string) {
    const file = await this.prisma.file.findFirst({ where: { id, ownerId: user.userId, status: 'PENDING' } });
    if (!file) throw new NotFoundException();

    const object = { Bucket: this.storage.bucket, Key: file.objectKey };
    const head = await this.storage.client.send(new HeadObjectCommand(object)).catch((err: unknown) => {
      if (err instanceof NotFound) return null;
      throw err;
    });
    if (!head) throw new BadRequestException('File has not been uploaded yet');
    if (head.ContentLength !== file.sizeBytes || head.ContentType !== file.mimeType) {
      await this.storage.client.send(new DeleteObjectCommand(object));
      throw new BadRequestException('Uploaded file does not match the declared size or type');
    }

    const ready = await this.prisma.file.update({ where: { id }, data: { status: 'READY' }, select: FILE_FIELDS });
    this.events.publish('file.uploaded', id, {
      ownerId: file.ownerId,
      collegeId: file.collegeId,
      title: ready.title,
      subject: ready.subject,
      courseCode: ready.courseCode,
      type: ready.type,
      visibility: ready.visibility,
    });
    return ready;
  }

  listMine(user: AuthUser) {
    return this.prisma.file.findMany({
      where: { ownerId: user.userId, status: 'READY' },
      select: FILE_FIELDS,
      orderBy: { createdAt: 'desc' },
      take: PAGE_SIZE,
    });
  }

  listPublic(user: AuthUser, query: ListPublicQuery) {
    return this.prisma.file.findMany({
      where: { ...query, collegeId: user.collegeId, visibility: 'PUBLIC', status: 'READY' },
      select: FILE_FIELDS,
      orderBy: { createdAt: 'desc' },
      take: PAGE_SIZE,
    });
  }

  async findOne(user: AuthUser, id: string) {
    const file = await this.prisma.file.findFirst({ where: { id, ...this.visibleTo(user) }, select: FILE_FIELDS });
    if (!file) throw new NotFoundException();
    return file;
  }

  async download(user: AuthUser, id: string) {
    const file = await this.prisma.file.findFirst({
      where: { id, ...this.visibleTo(user) },
      select: { objectKey: true, originalName: true, ownerId: true },
    });
    if (!file) throw new NotFoundException();

    // Owners downloading their own file don't count toward Exam Crunch.
    if (file.ownerId !== user.userId) {
      await this.prisma.download.upsert({
        where: { fileId_userId: { fileId: id, userId: user.userId } },
        create: { fileId: id, userId: user.userId },
        update: { downloadedAt: new Date() },
      });
    }

    const url = await getSignedUrl(
      this.storage.client,
      new GetObjectCommand({
        Bucket: this.storage.bucket,
        Key: file.objectKey,
        ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
      }),
      { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
    );
    return { url };
  }

  async crunch(user: AuthUser, query: CrunchQuery) {
    const since = new Date(Date.now() - CRUNCH_DAYS * 24 * 60 * 60 * 1000);
    const top = await this.prisma.download.groupBy({
      by: ['fileId'],
      where: {
        downloadedAt: { gte: since },
        file: { ...query, collegeId: user.collegeId, visibility: 'PUBLIC', status: 'READY' },
      },
      _count: { _all: true },
      orderBy: { _count: { fileId: 'desc' } },
      take: CRUNCH_SIZE,
    });

    const files = await this.prisma.file.findMany({
      where: { id: { in: top.map((t) => t.fileId) } },
      select: FILE_FIELDS,
    });
    const byId = new Map(files.map((f) => [f.id, f]));
    return top.flatMap((t) => {
      const file = byId.get(t.fileId);
      return file ? [{ ...file, downloads: t._count._all }] : [];
    });
  }

  async update(user: AuthUser, id: string, input: UpdateFileInput) {
    const before = await this.findOwned(user, id);
    const file = await this.prisma.file.update({ where: { id }, data: input, select: FILE_FIELDS });
    if (file.status === 'READY' && file.visibility !== before.visibility) {
      this.events.publish('file.visibility_changed', id, {
        ownerId: user.userId,
        collegeId: user.collegeId,
        visibility: file.visibility,
      });
    }
    return file;
  }

  async remove(user: AuthUser, id: string) {
    const file = await this.findOwned(user, id);
    await this.prisma.file.delete({ where: { id } });
    if (file.status === 'READY') {
      this.events.publish('file.deleted', id, { ownerId: user.userId, collegeId: user.collegeId });
    }
    await this.storage.client.send(new DeleteObjectCommand({ Bucket: this.storage.bucket, Key: file.objectKey }));
  }

  private async findOwned(user: AuthUser, id: string) {
    const file = await this.prisma.file.findFirst({
      where: { id, ownerId: user.userId },
      select: { objectKey: true, visibility: true, status: true },
    });
    if (!file) throw new NotFoundException();
    return file;
  }

  private visibleTo(user: AuthUser): Prisma.FileWhereInput {
    return {
      status: 'READY',
      OR: [{ ownerId: user.userId }, { visibility: 'PUBLIC', collegeId: user.collegeId }],
    };
  }
}