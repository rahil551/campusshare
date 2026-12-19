import {
  BadGatewayException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { RateLimitService } from '../common/rate-limit.service.js';
import { ValkeyService } from '../valkey/valkey.service.js';
import { AuthClient, AuthError } from './auth.client.js';
import { cookieOptions, LOGIN_COOKIE, SESSION_COOKIE } from './cookies.js';
import { GoogleOidcService, LoginCheck } from './google-oidc.service.js';
import { SessionService } from './session.service.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly config: ConfigService,
    private readonly google: GoogleOidcService,
    private readonly sessions: SessionService,
    private readonly auth: AuthClient,
    private readonly valkey: ValkeyService,
    private readonly limits: RateLimitService,
  ) {}

  private get cookies() {
    return cookieOptions(this.config.get('COOKIE_SECURE') === 'true');
  }

  private get frontend() {
    return this.config.getOrThrow<string>('FRONTEND_URL');
  }

  // ---- Google ----

  @Get('login')
  async login(@Req() req: Request, @Res() res: Response) {
    await this.limits.hit(`login:${req.ip}`, 20, 60);
    const start = await this.google.start();
    const check: Omit<LoginCheck, 'state'> = { nonce: start.nonce, codeVerifier: start.codeVerifier };
    await this.valkey.set(`login:${start.state}`, JSON.stringify(check), 'EX', 600);
    res.cookie(LOGIN_COOKIE, start.state, { ...this.cookies, maxAge: 10 * 60 * 1000 });
    res.redirect(start.url);
  }

  @Get('callback')
  async callback(@Req() req: Request, @Res() res: Response) {
    const state = req.query.state;
    const cookieState = req.cookies?.[LOGIN_COOKIE];
    res.clearCookie(LOGIN_COOKIE, this.cookies);

    if (typeof state !== 'string' || state !== cookieState) {
      return res.redirect(`${this.frontend}/login?error=expired`);
    }
    const raw = await this.valkey.getdel(`login:${state}`);
    if (!raw) return res.redirect(`${this.frontend}/login?error=expired`);
    const check = { ...(JSON.parse(raw) as Omit<LoginCheck, 'state'>), state };

    try {
      const callbackUrl = new URL(req.originalUrl, this.config.getOrThrow<string>('PUBLIC_URL'));
      const idToken = await this.google.finish(callbackUrl, check);
      const pair = await this.auth.google(idToken);
      const sid = await this.sessions.create(pair);
      res.cookie(SESSION_COOKIE, sid, { ...this.cookies, maxAge: THIRTY_DAYS_MS });
      return res.redirect(this.frontend);
    } catch (err) {
      const reason = err instanceof AuthError && err.status === 403 ? 'college' : 'failed';
      return res.redirect(`${this.frontend}/login?error=${reason}`);
    }
  }

  // ---- Email code (NEW) ----

  @Post('email/start')
  @HttpCode(204)
  async emailStart(@Req() req: Request, @Body() body: { email?: unknown }) {
    this.requireJson(req);
    await this.limits.hit(`email-start:${req.ip}`, 10, 60 * 60); // 10 code requests per hour per IP
    await this.forward(() => this.auth.emailStart(body?.email));
  }

  @Post('email/verify')
  @HttpCode(200)
  async emailVerify(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: { email?: unknown; code?: unknown },
  ) {
    this.requireJson(req);
    await this.limits.hit(`email-verify:${req.ip}`, 30, 60 * 60); // 30 code checks per hour per IP
    const pair = await this.forward(() => this.auth.emailVerify(body?.email, body?.code));
    const sid = await this.sessions.create(pair);
    res.cookie(SESSION_COOKIE, sid, { ...this.cookies, maxAge: THIRTY_DAYS_MS });
    return { ok: true };
  }

  // ---- Logout ----

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const sid = req.cookies?.[SESSION_COOKIE];
    if (sid) {
      const session = await this.sessions.destroy(sid);
      if (session) await this.auth.logout(session.refreshToken).catch(() => undefined);
    }
    res.clearCookie(SESSION_COOKIE, this.cookies);
  }

  /** JSON only: a plain HTML form on another site can't send JSON, which blocks login CSRF. */
  private requireJson(req: Request) {
    if (!req.is('application/json')) throw new UnsupportedMediaTypeException();
  }

  /** Pass Auth's 4xx messages to the browser; hide 5xx details. */
  private async forward<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof AuthError && err.status < 500) {
        throw new HttpException({ statusCode: err.status, message: err.message }, err.status);
      }
      throw new BadGatewayException('Sign-in is unavailable right now. Try again shortly.');
    }
  }
}