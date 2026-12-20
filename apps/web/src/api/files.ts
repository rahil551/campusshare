// File data for the screens: real calls to the BFF (/api/files/*).
import type { Access, Audience, CrunchItem, DocType, FileItem } from '../types';
import { EVERYONE } from '../audience';
import { UnauthorizedError } from './errors';
import { MOCK_COLLEGES } from './mock';
import { ApiError, liveFiles, type FileType, type LiveFile } from './files.live';

// Courses (api/courses.ts) still use the demo college's sample course list.
export function demoCollege() {
  return MOCK_COLLEGES[0];
}

export const PAST_PAPER_TYPES: DocType[] = ['END_SEM', 'MID_SEM'];
export const isPastPaper = (f: Pick<FileItem, 'docType'>) => PAST_PAPER_TYPES.includes(f.docType);

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// The audience file-svc stored (only PUBLIC files have one).
const audienceOf = (f: LiveFile): Audience =>
  f.visibility === 'PUBLIC'
    ? { programmes: f.audienceProgrammes ?? [], yearOfStudy: f.audienceYear ?? null }
    : EVERYONE;

// What file-svc needs for an Access chosen in the picker.
const audienceFields = (access: Access) => ({
  visibility: access.visibility,
  audienceProgrammes: access.visibility === 'PUBLIC' ? access.audience.programmes : [],
  audienceYear: access.visibility === 'PUBLIC' ? access.audience.yearOfStudy : null,
});

// The backend stores only NOTES or PAST_PAPER, so mid-sem vs end-sem isn't kept yet.
const toDocType = (t: FileType): DocType => (t === 'PAST_PAPER' ? 'END_SEM' : 'NOTES');
const toFileType = (d: DocType): FileType => (PAST_PAPER_TYPES.includes(d) ? 'PAST_PAPER' : 'NOTES');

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
function toItem(f: LiveFile, myId: string): FileItem {
  return {
    ...f,
    docType: toDocType(f.type),
    ownerName: f.ownerId === myId ? 'You' : 'A member',
    audience: audienceOf(f),
  };
}

function mineItem(f: LiveFile, myId: string): FileItem {
  return { ...toItem(f, myId), ownerId: myId, ownerName: 'You' };
}

// Downloads in the last 7 days. The backend only reports the top 10 (Exam Crunch),
// so every other file counts as 0.
async function weeklyDownloads(courseCode?: string): Promise<Map<string, number>> {
  try {
    const top = await liveFiles.crunch(courseCode);
    return new Map(top.map((f) => [f.id, f.downloads]));
  } catch {
    return new Map();
  }
}

const newest = (a: CrunchItem, b: CrunchItem) => b.createdAt.localeCompare(a.createdAt);
const byDownloads = (a: CrunchItem, b: CrunchItem) => b.downloads - a.downloads || newest(a, b);

const isNotFound = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 400);

export type PublicFilters = {
  q?: string;
  subject?: string;
  year?: number;
  pastPapersOnly?: boolean;
  sort?: 'downloads' | 'newest';
};

// GET /api/files/public?subject=&year=&type=  (q is filtered here: the backend has no text search)
export async function listPublicFiles(filters: PublicFilters = {}): Promise<CrunchItem[]> {
  const [{ id }, files, downloads] = await Promise.all([
    me(),
    liveFiles.publicList({
      subject: filters.subject,
      year: filters.year,
      type: filters.pastPapersOnly ? 'PAST_PAPER' : undefined,
    }),
    weeklyDownloads(),
  ]);
  const q = (filters.q ?? '').trim().toLowerCase();
  const items = files
    .filter((f) => !q || f.title.toLowerCase().includes(q) || f.courseCode.toLowerCase().includes(q))
    .map((f) => ({ ...toItem(f, id), downloads: downloads.get(f.id) ?? 0 }));
  return items.sort(filters.sort === 'downloads' ? byDownloads : newest);
}

// Past papers shared in the last 7 days (the note at the top of the Library).
export async function countNewPastPapers(): Promise<number> {
  const since = Date.now() - WEEK_MS;
  const papers = await liveFiles.publicList({ type: 'PAST_PAPER' });
  return papers.filter((f) => Date.parse(f.createdAt) > since).length;
}

// A course's public files, most downloaded this week first (newest when equal).
export async function listCourseFiles(code: string): Promise<CrunchItem[]> {
  const [{ id }, files, downloads] = await Promise.all([
    me(),
    liveFiles.publicList({ courseCode: code }),
    weeklyDownloads(code),
  ]);
  return files.map((f) => ({ ...toItem(f, id), downloads: downloads.get(f.id) ?? 0 })).sort(byDownloads);
}

// GET /api/files/mine
export async function listMyFiles(): Promise<FileItem[]> {
  const { id } = await me();
  return (await liveFiles.mine()).map((f) => mineItem(f, id));
}

// GET /api/files/:id  (404 when it doesn't exist or you're not allowed to see it)
export async function getFile(id: string): Promise<CrunchItem | null> {
  try {
    const [{ id: myId }, file] = await Promise.all([me(), liveFiles.get(id)]);
    const downloads = await weeklyDownloads(file.courseCode);
    return { ...toItem(file, myId), downloads: downloads.get(file.id) ?? 0 };
  } catch (e) {
    if (isNotFound(e)) return null;
    throw e;
  }
}

export type NewFileInput = Access & {
  docType: DocType;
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
      type: toFileType(input.docType),
      ...audienceFields(input),
    },
    file,
    onProgress,
  );
  return { ...mineItem(created, id), docType: input.docType };
}

// PATCH /api/files/:id with { visibility, audienceProgrammes, audienceYear }
export async function setAccess(id: string, access: Access): Promise<FileItem> {
  const { id: myId } = await me();
  return mineItem(await liveFiles.update(id, audienceFields(access)), myId);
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
