import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { CollegesService } from '../accounts/colleges.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailService } from './mail.service.js';

const CODE_TTL_MS = 10 * 60 * 1000; // a code lasts 10 minutes
const RESEND_AFTER_MS = 60 * 1000; // one code per minute per email
const MAX_PER_HOUR = 5; // five codes per hour per email
const MAX_ATTEMPTS = 5; // five guesses per code
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class EmailCodeService {
  private readonly secret: string;

  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly colleges: CollegesService,
    private readonly mail: MailService,
  ) {
    this.secret = config.getOrThrow<string>('EMAIL_CODE_SECRET');
  }

  async start(rawEmail: unknown): Promise<void> {
    const email = this.normalize(rawEmail);
    if (!(await this.colleges.findByEmail(email))) {
      throw new ForbiddenException('This email is not from an allowed college.');
    }

    const recent = await this.prisma.emailCode.findMany({
      where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (recent.length >= MAX_PER_HOUR) {
      throw new HttpException('Too many codes requested. Try again in an hour.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (recent[0] && Date.now() - recent[0].createdAt.getTime() < RESEND_AFTER_MS) {
      throw new HttpException('Please wait a minute before asking for another code.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.prisma.$transaction([
      // A new code cancels any older unused ones
      this.prisma.emailCode.updateMany({ where: { email, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.emailCode.create({
        data: { email, codeHash: this.hash(email, code), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
      }),
    ]);
    await this.mail.sendLoginCode(email, code);
  }

  /** Returns the verified email, or throws. */
  async verify(rawEmail: unknown, rawCode: unknown): Promise<string> {
    const email = this.normalize(rawEmail);
    const code = typeof rawCode === 'string' ? rawCode.trim() : '';
    if (!/^\d{6}$/.test(code)) throw new BadRequestException('Enter the 6-digit code from the email.');

    const record = await this.prisma.emailCode.findFirst({
      where: { email, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) throw new BadRequestException('This code has expired. Ask for a new one.');

    // Count the attempt BEFORE comparing, so parallel guesses can't skip the limit
    const attempt = await this.prisma.emailCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    if (attempt.attempts > MAX_ATTEMPTS) {
      await this.prisma.emailCode.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      throw new BadRequestException('Too many wrong codes. Ask for a new one.');
    }

    if (!this.matches(record.codeHash, this.hash(email, code))) {
      throw new BadRequestException('That code is not right. Check the email and try again.');
    }

    // Use the code exactly once, even if two requests arrive together
    const claimed = await this.prisma.emailCode.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) throw new BadRequestException('This code has already been used. Ask for a new one.');
    return email;
  }

  private normalize(email: unknown): string {
    if (typeof email !== 'string') throw new BadRequestException('Enter your college email.');
    const e = email.trim().toLowerCase();
    if (e.length > 254 || !EMAIL_RE.test(e)) throw new BadRequestException('Enter a valid email address.');
    return e;
  }

  private hash(email: string, code: string): string {
    return createHmac('sha256', this.secret).update(`${email}:${code}`).digest('hex');
  }

  private matches(a: string, b: string): boolean {
    const x = Buffer.from(a, 'hex');
    const y = Buffer.from(b, 'hex');
    return x.length === y.length && timingSafeEqual(x, y);
  }
}