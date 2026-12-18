import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DeleteObjectCommand, HeadObjectCommand, NotFound, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import { EXTENSIONS, type CreateFileInput, type ListPublicQuery } from './files.schema.js';

const UPLOAD_URL_TTL_SECONDS = 600;
const PAGE_SIZE = 50;

const FILE_FIELDS = {
  id: true,
  title: true,
  subject: true,
  courseCode: true,
  university: true,
  year: true,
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
  ) {}

  async create(user: AuthUser, input: CreateFileInput) {
    const objectKey = `${user.collegeId}/${user.userId}/${randomUUID()}${EXTENSIONS[input.mimeType]}`;
    const file = await this.prisma.file.create({
      data: { ...input, ownerId: user.userId, collegeId: user.collegeId, objectKey },
    });
    const uploadUrl = await getSignedUrl(
      this.storage.client,
      new PutObjectCommand({ Bucket: this.storage.bucket, Key: objectKey, ContentType: input.mimeType }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS },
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

    return this.prisma.file.update({ where: { id }, data: { status: 'READY' }, select: FILE_FIELDS });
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
    const file = await this.prisma.file.findFirst({
      where: {
        id,
        status: 'READY',
        OR: [{ ownerId: user.userId }, { visibility: 'PUBLIC', collegeId: user.collegeId }],
      },
      select: FILE_FIELDS,
    });
    if (!file) throw new NotFoundException();
    return file;
  }
}