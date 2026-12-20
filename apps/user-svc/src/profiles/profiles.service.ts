import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/jwt.guard.js';
import type { UpdateProfileDto } from './profiles.dto.js';

type ProfileRow = {
  accountId: string;
  displayName: string;
  department: string;
  branch: string | null;
  programme: string | null;
  semester: number | null;
};

const toDto = (p: ProfileRow) => ({
  id: p.accountId,
  displayName: p.displayName,
  department: p.department,
  branch: p.branch,
  programme: p.programme,
  semester: p.semester,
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
    const data = {
      displayName: dto.displayName.trim(),
      department: dto.department.trim(),
      branch: dto.branch?.trim() || null,
      programme: dto.programme ?? null,
      semester: dto.semester ?? null,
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
      select: { accountId: true, displayName: true, branch: true },
    });
    return rows.map((r) => ({ id: r.accountId, name: r.displayName, branch: r.branch }));
  }
}
