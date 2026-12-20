import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './access.guard.js';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
// First bytes of each allowed image type, so a renamed file can't pass as an image.
const MAGIC: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
};
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
type Status = (typeof STATUSES)[number];

const summary = {
  id: true,
  designation: true,
  department: true,
  status: true,
  reviewNote: true,
  createdAt: true,
  reviewedAt: true,
} as const;

function text(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string' || value.trim().length < 2 || value.trim().length > max) {
    throw new BadRequestException(`${field} must be 2 to ${max} characters`);
  }
  return value.trim();
}

function requireAdmin(user: AuthUser) {
  if (user.role !== 'ADMIN') throw new ForbiddenException();
}

@Injectable()
export class RoleRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthUser, body: Record<string, unknown>) {
    if (user.role !== 'STUDENT') throw new BadRequestException('Only student accounts can request faculty access');
    const designation = text(body.designation, 'Designation', 80);
    const department = text(body.department, 'Department', 80);

    const imageType = body.imageType;
    if (typeof imageType !== 'string' || !(imageType in MAGIC) || typeof body.imageBase64 !== 'string') {
      throw new BadRequestException('The ID card must be a JPEG or PNG image');
    }
    const image = Buffer.from(body.imageBase64, 'base64');
    if (image.length === 0 || image.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('The ID card image must be smaller than 2 MB');
    }
    if (!MAGIC[imageType].every((b, i) => image[i] === b)) {
      throw new BadRequestException('The ID card must be a JPEG or PNG image');
    }

    const pending = await this.prisma.roleRequest.findFirst({
      where: { accountId: user.id, status: 'PENDING' },
      select: { id: true },
    });
    if (pending) throw new ConflictException('You already have a request waiting for review');

    return this.prisma.roleRequest.create({
      data: {
        accountId: user.id,
        collegeId: user.collegeId,
        designation,
        department,
        idImage: image,
        idImageType: imageType,
      },
      select: summary,
    });
  }

  async mine(user: AuthUser) {
    const request = await this.prisma.roleRequest.findFirst({
      where: { accountId: user.id },
      orderBy: { createdAt: 'desc' },
      select: summary,
    });
    return { request };
  }

  async list(admin: AuthUser, status: unknown) {
    requireAdmin(admin);
    const s: Status = STATUSES.includes(status as Status) ? (status as Status) : 'PENDING';
    const rows = await this.prisma.roleRequest.findMany({
      where: { collegeId: admin.collegeId, status: s },
      orderBy: { createdAt: 'asc' },
      take: 100,
      select: { ...summary, account: { select: { email: true } } },
    });
    return rows.map(({ account, ...r }) => ({ ...r, email: account.email }));
  }

  async image(admin: AuthUser, id: string) {
    requireAdmin(admin);
    const r = await this.prisma.roleRequest.findFirst({
      where: { id, collegeId: admin.collegeId },
      select: { idImage: true, idImageType: true },
    });
    if (!r?.idImage || !r.idImageType) throw new NotFoundException('No ID card image for this request');
    return { contentType: r.idImageType, data: Buffer.from(r.idImage).toString('base64') };
  }

  async review(admin: AuthUser, id: string, approve: boolean, note: unknown) {
    requireAdmin(admin);
    const r = await this.prisma.roleRequest.findFirst({
      where: { id, collegeId: admin.collegeId },
      select: { id: true, status: true, accountId: true },
    });
    if (!r) throw new NotFoundException('Request not found');
    if (r.accountId === admin.id) throw new ForbiddenException('You cannot review your own request');
    if (r.status !== 'PENDING') throw new ConflictException('This request was already reviewed');

    const reviewNote = typeof note === 'string' && note.trim() ? note.trim().slice(0, 300) : null;
    await this.prisma.$transaction([
      this.prisma.roleRequest.update({
        where: { id: r.id },
        data: {
          status: approve ? 'APPROVED' : 'REJECTED',
          reviewedById: admin.id,
          reviewNote,
          reviewedAt: new Date(),
          idImage: null, // the ID card is deleted once reviewed
          idImageType: null,
        },
      }),
      ...(approve ? [this.prisma.account.update({ where: { id: r.accountId }, data: { role: 'FACULTY' } })] : []),
    ]);
  }
}
