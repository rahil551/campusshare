import type { CookieOptions } from 'express';

export const SESSION_COOKIE = 'cs_sid';
export const LOGIN_COOKIE = 'cs_login';

export function cookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure, path: '/' };
}