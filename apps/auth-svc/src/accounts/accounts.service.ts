import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CollegesService } from './colleges.service.js';

type SignInInput = { provider: string; providerSub: string; email: string };

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly colleges: CollegesService,
  ) {}

  async signIn(input: SignInInput) {
    const email = input.email.trim().toLowerCase();

    const college = await this.colleges.findByEmail(email);
    if (!college) {
      throw new ForbiddenException('This email is not from an allowed college.');
    }

    return this.prisma.account.upsert({
      where: {
        provider_providerSub: { provider: input.provider, providerSub: input.providerSub },
      },
      update: { email, lastLoginAt: new Date() },
      create: {
        email,
        provider: input.provider,
        providerSub: input.providerSub,
        collegeId: college.id,
        lastLoginAt: new Date(),
      },
    });
  }
}