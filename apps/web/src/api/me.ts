// The signed-in user. Mock for now; later the BFF.
import type { Profile } from '../types';
import { mockProfile } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Later: GET /api/me
export async function getMe(): Promise<Profile> {
  await delay(200);
  return { ...mockProfile };
}

export type ProfileUpdate = Pick<Profile, 'displayName' | 'department' | 'semester'>;

// Later: PATCH /api/me
export async function updateMe(changes: ProfileUpdate): Promise<Profile> {
  await delay(300);
  Object.assign(mockProfile, changes);
  return { ...mockProfile };
}

// Later: POST /auth/logout
export async function signOut(): Promise<void> {
  await delay(200);
}
