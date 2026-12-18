// The signed-in user: from the BFF in live mode, mock otherwise.
import type { College, Profile, Programme } from '../types';
import { UnauthorizedError } from './errors';
import { api } from './http';
import { LIVE } from './mode';
import { currentCollege, mockProfile, mockSession } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type ProfileUpdate = Pick<Profile, 'displayName' | 'department' | 'programme' | 'semester'>;

// ---- Live: GET /api/me returns only who you are. ----
type MeResponse = {
  id: string;
  email: string;
  role: Profile['role'];
  collegeId: string;
};

// Name, department, programme and semester have no backend yet (the user service is
// planned), so in live mode they are kept in this browser, per user, until it exists.
type LocalDetails = ProfileUpdate;

function detailsKey(userId: string) {
  return `campusshare.profile.${userId}`;
}

function readDetails(me: MeResponse): LocalDetails {
  const fallback: LocalDetails = {
    displayName: me.email.split('@')[0],
    department: '',
    programme: null,
    semester: null,
  };
  try {
    const raw = localStorage.getItem(detailsKey(me.id));
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<LocalDetails>;
    return {
      displayName: typeof saved.displayName === 'string' && saved.displayName ? saved.displayName : fallback.displayName,
      department: typeof saved.department === 'string' ? saved.department : '',
      programme: (['BTECH', 'MTECH', 'PHD'] as Programme[]).includes(saved.programme as Programme)
        ? (saved.programme as Programme)
        : null,
      semester: typeof saved.semester === 'number' ? saved.semester : null,
    };
  } catch {
    return fallback;
  }
}

function toProfile(me: MeResponse): Profile {
  // The BFF sends only the college id. Its name isn't available yet, so screens say
  // "your college"; the email domain stands in for the full name on the Profile page.
  const domain = me.email.split('@')[1] ?? '';
  const college: College = { id: me.collegeId, name: domain, shortName: 'your college', domain };
  return { id: me.id, email: me.email, role: me.role, college, ...readDetails(me) };
}

// ---- Mock ----
function mockSignedIn(): Profile {
  const email = mockSession.email;
  const college = currentCollege();
  if (!email || !college) throw new UnauthorizedError();
  return { ...mockProfile, email, college };
}

// GET /api/me: 200 with the user, 401 when signed out.
export async function getMe(): Promise<Profile> {
  if (LIVE) return toProfile(await api<MeResponse>('/api/me'));
  await delay(200);
  return mockSignedIn();
}

// Live: saved in this browser until the user service has PATCH /api/me.
export async function updateMe(changes: ProfileUpdate): Promise<Profile> {
  if (LIVE) {
    const me = await api<MeResponse>('/api/me');
    localStorage.setItem(detailsKey(me.id), JSON.stringify(changes));
    return toProfile(me);
  }
  await delay(300);
  mockSignedIn();
  Object.assign(mockProfile, changes);
  return mockSignedIn();
}

// POST /auth/logout (204). The BFF ends the session and clears the cookie.
export async function signOut(): Promise<void> {
  if (LIVE) {
    await api<void>('/auth/logout', { method: 'POST' });
    return;
  }
  await delay(200);
  mockSession.end();
}
