// File data for the screens. Returns mock data for now;
// when the BFF is ready, only this file changes.
import type { FileItem } from '../types';
import { ME_ID, mockFiles } from './mock';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type PublicFilters = {
  q?: string;
  subject?: string;
  year?: number;
};

// Later: GET /api/files/public?q=&subject=&year=
export async function listPublicFiles(filters: PublicFilters = {}): Promise<FileItem[]> {
  await delay(400);
  const q = (filters.q ?? '').trim().toLowerCase();
  return mockFiles.filter(
    (f) =>
      f.visibility === 'PUBLIC' &&
      f.status === 'READY' &&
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

// Later: GET /api/files/:id (404 for someone else's private file)
export async function getFile(id: string): Promise<FileItem | null> {
  await delay(300);
  const file = mockFiles.find((f) => f.id === id);
  if (!file) return null;
  if (file.visibility === 'PRIVATE' && file.ownerId !== ME_ID) return null;
  return file;
}
