// Signing in. Mock for now; later the BFF.
import { findMockCollege, mockProfile, mockTeacher, mockSession } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// A well-formed email: name@domain.tld. Whether the domain belongs to a college on
// CampusShare is decided by the server (auth-svc's college list), not here.
export function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export type SignInFailure = 'college' | 'credentials' | 'failed';

export class SignInError extends Error {
  readonly reason: SignInFailure;
  constructor(reason: SignInFailure) {
    super(`Sign-in failed: ${reason}`);
    this.name = 'SignInError';
    this.reason = reason;
  }
}

// Mock mode only: the backend has no password sign-in yet, so the email form is hidden
// in live mode. If the auth service adds it, this becomes a POST to the BFF.
export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!isEmail(email)) throw new SignInError('credentials');
  if (!password) throw new SignInError('credentials');
  await delay(500);
  if (!findMockCollege(email)) throw new SignInError('college');
  mockSession.start(email.trim().toLowerCase());
}

// Live mode: "Continue with Google" is a plain link to this BFF route. The BFF sends the
// browser to Google, back to /auth/callback, checks the college list, sets the HttpOnly
// cs_sid cookie and returns to / (or to /login?error=college|expired|failed).
export const GOOGLE_LOGIN_URL = '/auth/login';

// Mock mode: sign in as the sample student and go straight into the app.
export function startGoogleLogin(enterApp: () => void): void {
  mockSession.start(mockProfile.email);
  enterApp();
}

export function startFacultyDemo() {
  mockSession.start(mockTeacher.email);
}

async function emailErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.message === 'string') return data.message;
  } catch {
    /* no JSON body */
  }
  return res.status === 429 ? 'Too many tries. Please wait and try again.' : 'Something went wrong. Please try again.';
}

export async function requestEmailCode(email: string): Promise<void> {
  const res = await fetch('/auth/email/start', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw new Error(await emailErrorMessage(res));
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const res = await fetch('/auth/email/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  if (!res.ok) throw new Error(await emailErrorMessage(res));
}
