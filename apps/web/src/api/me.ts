// The signed-in user. Mock for now; later GET /api/me.
import type { Profile } from '../types';
import { mockProfile } from './mock';

export async function getMe(): Promise<Profile> {
  await new Promise<void>((resolve) => setTimeout(resolve, 200));
  return mockProfile;
}
