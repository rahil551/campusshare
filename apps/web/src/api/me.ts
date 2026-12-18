// The signed-in user. Mock for now; later the BFF.
import type { Profile } from '../types';
import { UnauthorizedError } from './errors';
import { currentCollege, mockProfile, mockSession } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function signedIn(): Profile {
  const email = mockSession.email;
  const college = currentCollege();
  if (!email || !college) throw new UnauthorizedError();
  return { ...mockProfile, email, college };
}

// Later: GET /api/me (401 when not signed in). Includes the student's college.
export async function getMe(): Promise<Profile> {
  await delay(200);
  return signedIn();
}

export type ProfileUpdate = Pick<Profile, 'displayName' | 'department' | 'programme' | 'semester'>;

// Later: PATCH /api/me
export async function updateMe(changes: ProfileUpdate): Promise<Profile> {
  await delay(300);
  signedIn();
  Object.assign(mockProfile, changes);
  return signedIn();
}

// Later: POST /auth/logout
export async function signOut(): Promise<void> {
  await delay(200);
  mockSession.end();
}
