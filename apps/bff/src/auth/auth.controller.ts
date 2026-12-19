import { Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { ValkeyService } from '../valkey/valkey.service.js';
import { AuthClient, AuthError } from './auth.client.js';
import { cookieOptions, LOGIN_COOKIE, SESSION_COOKIE } from './cookies.js';
import { GoogleOidcService, LoginCheck } from './google-oidc.service.js';
import { SessionService } from './session.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly config: ConfigService,
    private readonly google: GoogleOidcService,
    private readonly sessions: SessionService,
    private readonly auth: AuthClient,
    private readonly valkey: ValkeyService,
  ) {}

  private get cookies() {
    return cookieOptions(this.config.get('COOKIE_SECURE') === 'true');
  }

  private get frontend() {
    return this.config.getOrThrow<string>('FRONTEND_URL');
  }

  @Get('login')
  async login(@Res() res: Response) {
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
      res.cookie(SESSION_COOKIE, sid, { ...this.cookies, maxAge: 30 * 24 * 60 * 60 * 1000 });
      return res.redirect(this.frontend);
    } catch (err) {
      const reason = err instanceof AuthError && err.status === 403 ? 'college' : 'failed';
      return res.redirect(`${this.frontend}/login?error=${reason}`);
    }
  }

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
}