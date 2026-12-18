// The signed-in user. Mock for now; later the BFF.
import type { Profile } from '../types';
import { UnauthorizedError } from './errors';
import { mockProfile, mockSession } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Later: GET /api/me (401 when not signed in)
export async function getMe(): Promise<Profile> {
  await delay(200);
  const email = mockSession.email;
  if (!email) throw new UnauthorizedError();
  return { ...mockProfile, email };
}

export type ProfileUpdate = Pick<Profile, 'displayName' | 'department' | 'programme' | 'semester'>;

// Later: PATCH /api/me
export async function updateMe(changes: ProfileUpdate): Promise<Profile> {
  await delay(300);
  const email = mockSession.email;
  if (!email) throw new UnauthorizedError();
  Object.assign(mockProfile, changes);
  return { ...mockProfile, email };
}

// Later: POST /auth/logout
export async function signOut(): Promise<void> {
  await delay(200);
  mockSession.end();
}
