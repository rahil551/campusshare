// File data for the screens. Returns mock data for now;
// when the BFF is ready, only this file changes.
import type { Access, FileItem } from '../types';
import { canSee } from '../audience';
import { ME_ID, mockFiles, mockProfile } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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
  return mockFiles.filter(
    (f) =>
      f.visibility === 'PUBLIC' &&
      f.status === 'READY' &&
      canSee(f, mockProfile) &&
      (!q || f.title.toLowerCase().includes(q) || f.courseCode.toLowerCase().includes(q)) &&
      (!filters.subject || f.subject === filters.subject) &&
      (!filters.year || f.year === filters.year),
  );
}

// Later: GET /api/files/mine
export async function listMyFiles(): Promise<FileItem[]> {
  await delay(400);
  return mockFiles.filter((f) => f.ownerId === ME_ID);
}

// Later: GET /api/files/:id (404 when you're not allowed to see it)
export async function getFile(id: string): Promise<FileItem | null> {
  await delay(300);
  const file = mockFiles.find((f) => f.id === id);
  if (!file || !canSee(file, mockProfile)) return null;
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
  return new Promise((resolve) => {
    let percent = 0;
    onProgress(0);
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 10);
      onProgress(percent);
      if (percent === 100) {
        clearInterval(timer);
        const item: FileItem = {
          id: `f${Date.now()}`,
          ownerId: ME_ID,
          ownerName: mockProfile.displayName,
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
  const file = mockFiles.find((f) => f.id === id && f.ownerId === ME_ID);
  if (!file) throw new Error('Not found');
  file.visibility = access.visibility;
  file.audience = { ...access.audience };
  return { ...file };
}

// Later: DELETE /api/files/:id
export async function deleteFile(id: string): Promise<void> {
  await delay(300);
  const index = mockFiles.findIndex((f) => f.id === id && f.ownerId === ME_ID);
  if (index === -1) throw new Error('Not found');
  mockFiles.splice(index, 1);
}

// Later: GET /api/files/:id/download -> a short-lived URL to open.
// Mock: there is no real file yet, so it returns null.
export async function getDownloadUrl(_id: string): Promise<string | null> {
  await delay(200);
  return null;
}