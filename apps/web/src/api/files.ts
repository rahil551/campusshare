// File data for the screens. Returns mock data for now;
// when the BFF is ready, only this file changes.
import type { Access, CrunchItem, FileItem } from '../types';
import { canSee } from '../audience';
import { UnauthorizedError } from './errors';
import { currentCollege, MOCK_COLLEGES, mockDownloadedByMe, mockFiles, mockWeeklyDownloads, mockUser } from './mock';
import { LIVE } from './mode';
import type { MockFile } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Only the signed-in student's college. Like file-svc, every query is limited to the
// college from the session, so no college ever sees another college's files.
// Live mode: sign-in is real, but files don't go through the BFF yet, so every screen
// shows the demo college's sample files until the file routes are added.
function demoCollege() {
  return LIVE ? MOCK_COLLEGES[0] : currentCollege();
}

function collegeFiles(): MockFile[] {
  const college = demoCollege();
  if (!college) throw new UnauthorizedError();
  return mockFiles.filter((f) => f.collegeId === college.id);
}

export type PublicFilters = {
  q?: string;
  subject?: string;
  year?: number;
};

// Later: GET /api/files/public?q=&subject=&year=
// Only public files the signed-in student is allowed to see (their programme and year).
export async function listPublicFiles(filters: PublicFilters = {}): Promise<FileItem[]> {
  await delay(400);
  const q = (filters.q ?? '').trim().toLowerCase();
  return collegeFiles().filter(
    (f) =>
      f.visibility === 'PUBLIC' &&
      f.status === 'READY' &&
      canSee(f, mockUser()) &&
      (!q || f.title.toLowerCase().includes(q) || f.courseCode.toLowerCase().includes(q)) &&
      (!filters.subject || f.subject === filters.subject) &&
      (!filters.year || f.year === filters.year),
  );
}

// Later: GET /api/files/mine
export async function listMyFiles(): Promise<FileItem[]> {
  await delay(400);
  return collegeFiles().filter((f) => f.ownerId === mockUser().id);
}

// Later: GET /api/files/:id (404 when you're not allowed to see it)
export async function getFile(id: string): Promise<FileItem | null> {
  await delay(300);
  const file = collegeFiles().find((f) => f.id === id);
  if (!file || !canSee(file, mockUser())) return null;
  return { ...file };
}

export type NewFileInput = Access & {
  title: string;
  subject: string;
  courseCode: string;
  year: number;
};

// Mock upload with fake progress.
// Later, three steps:
//   1. POST /api/files with the fields + originalName, mimeType, sizeBytes -> { id, uploadUrl }
//   2. PUT the bytes to uploadUrl with XMLHttpRequest (upload.onprogress drives onProgress)
//   3. POST /api/files/:id/complete -> the file turns from PENDING to READY
export function uploadFile(
  input: NewFileInput,
  file: File,
  onProgress: (percent: number) => void,
): Promise<FileItem> {
  const college = demoCollege();
  if (!college) return Promise.reject(new UnauthorizedError());
  return new Promise((resolve) => {
    let percent = 0;
    onProgress(0);
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 10);
      onProgress(percent);
      if (percent === 100) {
        clearInterval(timer);
        const item: MockFile = {
          id: `f${Date.now()}`,
          collegeId: college.id,
          ownerId: mockUser().id,
          ownerName: mockUser().displayName,
          ...input,
          originalName: file.name,
          sizeBytes: file.size,
          mimeType: file.type || 'application/octet-stream',
          status: 'READY',
          createdAt: new Date().toISOString(),
        };
        mockFiles.unshift(item);
        resolve(item);
      }
    }, 200);
  });
}

// Later: PATCH /api/files/:id with { visibility, audience }
export async function setAccess(id: string, access: Access): Promise<FileItem> {
  await delay(300);
  const file = collegeFiles().find((f) => f.id === id && f.ownerId === mockUser().id);
  if (!file) throw new Error('Not found');
  file.visibility = access.visibility;
  file.audience = { ...access.audience, programmes: [...access.audience.programmes] };
  return { ...file };
}

// Later: DELETE /api/files/:id
export async function deleteFile(id: string): Promise<void> {
  await delay(300);
  const file = collegeFiles().find((f) => f.id === id && f.ownerId === mockUser().id);
  if (!file) throw new Error('Not found');
  mockFiles.splice(mockFiles.indexOf(file), 1);
}

// Later: GET /api/files/:id/download -> { url }, a short-lived link to open.
// The backend also records the download for Exam Crunch.
// Mock: there is no real file yet, so it returns null (but still counts the download).
export async function getDownloadUrl(id: string): Promise<string | null> {
  await delay(200);
  const file = collegeFiles().find((f) => f.id === id);
  if (!file || !canSee(file, mockUser())) throw new Error('Not found');
  if (!mockDownloadedByMe.has(id)) {
    mockDownloadedByMe.add(id);
    mockWeeklyDownloads.set(id, (mockWeeklyDownloads.get(id) ?? 0) + 1);
  }
  return null;
}

// Later: GET /api/files/crunch?courseCode=CS301
// The 10 public files downloaded most in the last 7 days, most downloaded first.
export async function listCrunch(courseCode?: string): Promise<CrunchItem[]> {
  await delay(400);
  const code = courseCode?.trim().toUpperCase();
  return collegeFiles()
    .filter(
      (f) =>
        f.visibility === 'PUBLIC' &&
        f.status === 'READY' &&
        canSee(f, mockUser()) &&
        (!code || f.courseCode === code),
    )
    .map((f) => ({ ...f, downloads: mockWeeklyDownloads.get(f.id) ?? 0 }))
    .filter((f) => f.downloads > 0)
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, 10);
}