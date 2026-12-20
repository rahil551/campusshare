// The signed-in user: from the BFF in live mode, mock otherwise.
import type { College, Profile } from '../types';
import { UnauthorizedError } from './errors';
import { api } from './http';
import { LIVE } from './mode';
import { currentCollege, mockSession, mockUser } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type ProfileUpdate = Pick<Profile, 'displayName' | 'department' | 'programme' | 'semester'> & {
  designation?: string | null;
  courses?: string[];
};

// ---- Live ----
// GET /api/me: who you are (from the sign-in token).
type MeResponse = {
  id: string;
  email: string;
  role: Profile['role'];
  collegeId: string;
};

// GET/PUT /api/profile/me: your details (user service).
type ProfileResponse = Pick<Profile, 'displayName' | 'department' | 'programme' | 'semester'> & {
  id: string;
  designation: string | null;
  courses: string[];
};

function toProfile(me: MeResponse, details: ProfileResponse): Profile {
  // The BFF sends only the college id, so the email domain stands in for the name.
  const domain = me.email.split('@')[1] ?? '';
  const college: College = { id: me.collegeId, name: domain, shortName: 'your college', domain };
  return {
    id: me.id,
    email: me.email,
    role: me.role,
    college,
    displayName: details.displayName,
    department: details.department,
    programme: details.programme,
    semester: details.semester,
    designation: details.designation ?? null,
    courses: details.courses ?? [],
  };
}

// ---- Mock ----
function mockSignedIn(): Profile {
  const email = mockSession.email;
  const college = currentCollege();
  if (!email || !college) throw new UnauthorizedError();
  return { ...mockUser(), email, college };
}

// GET /api/me + GET /api/profile/me: 401 when signed out.
export async function getMe(): Promise<Profile> {
  if (LIVE) {
    const me = await api<MeResponse>('/api/me');
    const details = await api<ProfileResponse>('/api/profile/me');
    return toProfile(me, details);
  }
  await delay(200);
  return mockSignedIn();
}

// PUT /api/profile/me: saved in the user service, so it follows you to every device.
export async function updateMe(changes: ProfileUpdate): Promise<Profile> {
  if (LIVE) {
    const me = await api<MeResponse>('/api/me');
    const details = await api<ProfileResponse>('/api/profile/me', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        displayName: changes.displayName.trim(),
        department: changes.department.trim(),
        programme: changes.programme,
        semester: changes.semester,
        designation: changes.designation ?? null,
        courses: changes.courses ?? [],
      }),
    });
    return toProfile(me, details);
  }
  await delay(300);
  mockSignedIn();
  Object.assign(mockUser(), changes);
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
