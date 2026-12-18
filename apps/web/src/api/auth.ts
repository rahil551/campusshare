// Signing in. Mock for now; later the BFF.
import { findMockCollege, mockProfile, mockSession } from './mock';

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

// Later: POST /auth/login with { email, password }.
// The BFF checks the password and that the email's domain belongs to a college on
// CampusShare, then sets the session cookie.
// 401 -> wrong email or password, 403 -> the college isn't on CampusShare.
export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!isEmail(email)) throw new SignInError('credentials');
  if (!password) throw new SignInError('credentials');
  await delay(500);
  if (!findMockCollege(email)) throw new SignInError('college');
  mockSession.start(email.trim().toLowerCase());
}

// Later: send the browser to the BFF, which runs Google sign-in and then checks the
// account's email domain against the college list:
//   window.location.assign('/auth/login?provider=google');
// If the Google account's college isn't on CampusShare, the BFF sends the browser
// back to /login?error=college.
//
// Mock: sign in as the sample student and go straight into the app.
export function startGoogleLogin(enterApp: () => void): void {
  mockSession.start(mockProfile.email);
  enterApp();
}
