// Fake data for building the UI before the BFF exists.
// Only files in src/api/ may import this.
import type { Audience, FileItem, Profile } from '../types';

export const ME_ID = 'u1';

export const mockProfile: Profile = {
  id: ME_ID,
  email: 't24cs001@nitm.ac.in',
  role: 'STUDENT',
  displayName: 'Priya Sharma',
  department: 'Computer Science and Engineering',
  programme: 'BTECH',
  semester: 3,
};

// Who is signed in, kept in sessionStorage so a page refresh keeps you signed in.
// Closing the tab signs you out.
const SESSION_KEY = 'campusshare.mockSession';

export const mockSession = {
  get email(): string | null {
    return sessionStorage.getItem(SESSION_KEY);
  },
  start(email: string) {
    sessionStorage.setItem(SESSION_KEY, email);
  },
  end() {
    sessionStorage.removeItem(SESSION_KEY);
  },
};

const MB = 1024 * 1024;
const ALL: Audience = { programmes: [], yearOfStudy: null };

export const mockFiles: FileItem[] = [
  {
    id: 'f1', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'DBMS 2024 end-sem paper', subject: 'DBMS', courseCode: 'CS301', year: 2024,
    originalName: 'dbms-2024-endsem.pdf', sizeBytes: 1.2 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', createdAt: '2026-12-10T10:15:00Z',
  },
  {
    id: 'f2', ownerId: 'u2', ownerName: 'Arjun Das',
    title: 'Normalization notes (1NF to BCNF)', subject: 'DBMS', courseCode: 'CS301', year: 2025,
    originalName: 'normalization.pdf', sizeBytes: 2.4 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', createdAt: '2026-12-12T08:40:00Z',
  },
  {
    id: 'f3', ownerId: 'u3', ownerName: 'Meena Kharkongor',
    title: 'OS scheduling cheat sheet', subject: 'Operating Systems', courseCode: 'CS302', year: 2025,
    originalName: 'os-scheduling.pdf', sizeBytes: 0.5 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', createdAt: '2026-12-14T16:05:00Z',
  },
  {
    id: 'f4', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'My DSA lab record', subject: 'Data Structures', courseCode: 'CS201', year: 2025,
    originalName: 'dsa-lab.pdf', sizeBytes: 3.1 * MB, mimeType: 'application/pdf',
    visibility: 'PRIVATE', audience: ALL, status: 'READY', createdAt: '2026-12-15T11:20:00Z',
  },
  {
    id: 'f5', ownerId: 'u2', ownerName: 'Arjun Das',
    title: 'Computer Networks 2023 mid-sem', subject: 'Computer Networks', courseCode: 'CS303', year: 2023,
    originalName: 'cn-2023-midsem.pdf', sizeBytes: 0.9 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: { programmes: ['MTECH', 'PHD'], yearOfStudy: null }, status: 'READY', createdAt: '2026-12-16T09:00:00Z',
  },
  {
    id: 'f6', ownerId: 'u4', ownerName: 'Rohit Singh',
    title: 'Linear algebra problem set', subject: 'Mathematics', courseCode: 'MA201', year: 2024,
    originalName: 'linear-algebra.pdf', sizeBytes: 1.7 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: { programmes: ['BTECH'], yearOfStudy: 2 }, status: 'READY', createdAt: '2026-12-16T14:30:00Z',
  },
  {
    id: 'f7', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'Trees and graphs summary', subject: 'Data Structures', courseCode: 'CS201', year: 2026,
    originalName: 'trees-graphs.pdf', sizeBytes: 0.8 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', createdAt: '2026-12-17T19:45:00Z',
  },
  {
    id: 'f8', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'OS assignment 2 draft', subject: 'Operating Systems', courseCode: 'CS302', year: 2026,
    originalName: 'os-assignment2.docx', sizeBytes: 0.3 * MB,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    visibility: 'PRIVATE', audience: ALL, status: 'PENDING', createdAt: '2026-12-18T07:10:00Z',
  },
];

// Downloads in the last 7 days, per file, for Exam Crunch.
// Like the backend, each student counts once per file.
export const mockWeeklyDownloads = new Map<string, number>([
  ['f1', 14],
  ['f2', 9],
  ['f3', 21],
  ['f5', 7],
  ['f6', 4],
  ['f7', 11],
]);
export const mockDownloadedByMe = new Set<string>();
