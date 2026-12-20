// File data for the screens: real calls to the BFF (/api/files/*).
import type { Access, Audience, CrunchItem, FileItem } from '../types';
import { UnauthorizedError } from './errors';
import { ApiError, liveFiles, type LiveFile } from './files.live';

// The backend has no audience yet: a public file is visible to the whole college.
const EVERYONE: Audience = { programmes: [], yearOfStudy: null };

type Me = { id: string; email: string; role: string; collegeId: string };
let mePromise: Promise<Me> | null = null;

function me(): Promise<Me> {
  if (!mePromise) {
    mePromise = fetch('/api/me', { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) {
        mePromise = null;
        throw new UnauthorizedError();
      }
      return r.json();
    });
  }
  return mePromise;
}

// Backend file -> the shape the screens expect.
function toItem(f: LiveFile & { ownerId?: string }, myId: string): FileItem {
  const ownerId = f.ownerId ?? '';
  return {
    ...f,
    ownerId,
    ownerName: ownerId === myId ? 'You' : 'A student',
    audience: EVERYONE,
  };
}

// For files we know are ours (mine, upload, update).
function mineItem(f: LiveFile, myId: string): FileItem {
  return { ...toItem(f, myId), ownerId: myId, ownerName: 'You' };
}

const isNotFound = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 400);

export type PublicFilters = {
  q?: string;
  subject?: string;
  year?: number;
};

// GET /api/files/public?subject=&year=  (q is filtered here: the backend has no text search)
export async function listPublicFiles(filters: PublicFilters = {}): Promise<FileItem[]> {
  const { id } = await me();
  const q = (filters.q ?? '').trim().toLowerCase();
  const files = await liveFiles.publicList({ subject: filters.subject, year: filters.year });
  return files
    .filter((f) => !q || f.title.toLowerCase().includes(q) || f.courseCode.toLowerCase().includes(q))
    .map((f) => toItem(f, id));
}

// GET /api/files/mine
export async function listMyFiles(): Promise<FileItem[]> {
  const { id } = await me();
  return (await liveFiles.mine()).map((f) => mineItem(f, id));
}

// GET /api/files/:id  (404 when it doesn't exist or you're not allowed to see it)
export async function getFile(id: string): Promise<FileItem | null> {
  try {
    const { id: myId } = await me();
    return toItem(await liveFiles.get(id), myId);
  } catch (e) {
    if (isNotFound(e)) return null;
    throw e;
  }
}

export type NewFileInput = Access & {
  title: string;
  subject: string;
  courseCode: string;
  year: number;
};

// POST /api/files -> PUT bytes to uploadUrl -> POST /api/files/:id/complete
export async function uploadFile(
  input: NewFileInput,
  file: File,
  onProgress: (percent: number) => void,
): Promise<FileItem> {
  const { id, email } = await me();
  const created = await liveFiles.upload(
    {
      title: input.title.trim(),
      subject: input.subject.trim(),
      courseCode: input.courseCode.trim().toUpperCase(),
      university: email.split('@')[1] ?? 'college', // backend needs it; the form doesn't ask
      year: Number(input.year),
      type: 'NOTES', // the form doesn't ask yet
      visibility: input.visibility,
    },
    file,
    onProgress,
  );
  return mineItem(created, id);
}

// PATCH /api/files/:id with { visibility }  (audience isn't in the backend yet)
export async function setAccess(id: string, access: Access): Promise<FileItem> {
  const { id: myId } = await me();
  return mineItem(await liveFiles.update(id, { visibility: access.visibility }), myId);
}

// DELETE /api/files/:id
export async function deleteFile(id: string): Promise<void> {
  await liveFiles.remove(id);
}

// GET /api/files/:id/download -> { url }, a short-lived link. Also counts for Exam Crunch.
export async function getDownloadUrl(id: string): Promise<string | null> {
  return liveFiles.downloadUrl(id);
}

// GET /api/files/crunch?courseCode=CS301  (top 10 public files by downloads, last 7 days)
export async function listCrunch(courseCode?: string): Promise<CrunchItem[]> {
  const { id } = await me();
  const code = courseCode?.trim().toUpperCase();
  return (await liveFiles.crunch(code)).map((f) => ({ ...toItem(f, id), downloads: f.downloads }));
}