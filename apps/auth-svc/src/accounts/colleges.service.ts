import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CollegesService {
  constructor(private readonly prisma: PrismaService) {}

  /** "ravi@cse.nitm.ac.in" matches the college with domain "cse.nitm.ac.in" or "nitm.ac.in". */
  async findByEmail(email: string) {
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain) return null;

    const parts = domain.split('.');
    const candidates = parts.slice(0, -1).map((_, i) => parts.slice(i).join('.'));

    const matches = await this.prisma.college.findMany({
      where: { domain: { in: candidates } },
    });
    return matches.sort((a, b) => b.domain.length - a.domain.length)[0] ?? null;
  }
}