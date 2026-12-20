import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import type { UpdateProfileDto } from './profiles.dto.js';

type ProfileRow = {
  accountId: string;
  displayName: string;
  department: string;
  programme: string | null;
  semester: number | null;
  designation: string | null;
  courses: string[];
};

const toDto = (p: ProfileRow) => ({
  id: p.accountId,
  displayName: p.displayName,
  department: p.department,
  programme: p.programme,
  semester: p.semester,
  designation: p.designation,
  courses: p.courses,
});

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  // Creates the profile on first call.
  async ensure(user: AuthUser) {
    return this.prisma.profile.upsert({
      where: { accountId: user.id },
      update: {},
      create: {
        accountId: user.id,
        collegeId: user.collegeId,
        displayName: user.email.split('@')[0].slice(0, 60),
      },
    });
  }

  async me(user: AuthUser) {
    return toDto(await this.ensure(user));
  }

  async update(user: AuthUser, dto: UpdateProfileDto) {
    const student = user.role === 'STUDENT';
    // Students have a programme and semester; everyone else a designation and the courses they teach.
    const data = {
      displayName: dto.displayName.trim(),
      department: dto.department.trim(),
      programme: student ? (dto.programme ?? null) : null,
      semester: student ? (dto.semester ?? null) : null,
      designation: student ? null : dto.designation?.trim() || null,
      courses: student ? [] : [...new Set((dto.courses ?? []).map((c) => c.trim().toUpperCase()))],
    };
    const p = await this.prisma.profile.upsert({
      where: { accountId: user.id },
      update: data,
      create: { accountId: user.id, collegeId: user.collegeId, ...data },
    });
    return toDto(p);
  }

  // Names for the BFF. Same college only.
  async batch(user: AuthUser, ids: string[]) {
    const rows = await this.prisma.profile.findMany({
      where: { collegeId: user.collegeId, accountId: { in: [...new Set(ids)] } },
      select: { accountId: true, displayName: true, department: true },
    });
    return rows.map((r) => ({ id: r.accountId, name: r.displayName, branch: r.department || null }));
  }
}
