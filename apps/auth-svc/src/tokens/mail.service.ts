import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transport: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.transport = nodemailer.createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.getOrThrow<string>('SMTP_PORT')),
      secure: false,
    });
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  async sendLoginCode(to: string, code: string) {
    await this.transport.sendMail({
      from: this.from,
      to,
      subject: `${code} is your CampusShare sign-in code`,
      text:
        `Your CampusShare sign-in code is ${code}.\n\n` +
        `It expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
    });
  }
}