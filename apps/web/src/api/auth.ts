// Signing in. Mock for now; later the BFF.
import { COLLEGE_DOMAIN } from '../constants';
import { mockProfile, mockSession } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// True only for name@nitm.ac.in (any letter case). Other domains, and
// look-alikes such as nitm.ac.in.evil.com or mail.nitm.ac.in, are rejected.
export function isCollegeEmail(email: string): boolean {
  const value = email.trim().toLowerCase();
  const at = value.lastIndexOf('@');
  if (at < 1) return false;
  const name = value.slice(0, at);
  const domain = value.slice(at + 1);
  return domain === COLLEGE_DOMAIN && /^[a-z0-9._%+-]+$/.test(name);
}

export type SignInFailure = 'domain' | 'credentials' | 'failed';

export class SignInError extends Error {
  readonly reason: SignInFailure;
  constructor(reason: SignInFailure) {
    super(`Sign-in failed: ${reason}`);
    this.name = 'SignInError';
    this.reason = reason;
  }
}

// Later: POST /auth/login with { email, password }.
// The BFF checks the password and the domain, then sets the session cookie.
// 401 -> wrong email or password, 403 -> not an NITM email.
export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!isCollegeEmail(email)) throw new SignInError('domain');
  if (!password) throw new SignInError('credentials');
  await delay(500);
  mockSession.start(email.trim().toLowerCase());
}

// Later: send the browser to the BFF, which runs Google sign-in for NITM
// accounts only (Google's hd=nitm.ac.in hint, checked again on the server):
//   window.location.assign('/auth/login?provider=google');
// If the Google account is not @nitm.ac.in, the BFF sends the browser back
// to /login?error=domain.
//
// Mock: sign in as the sample student and go straight into the app.
export function startGoogleLogin(enterApp: () => void): void {
  mockSession.start(mockProfile.email);
  enterApp();
}
