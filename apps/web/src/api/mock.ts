// Fake data for building the UI before the BFF exists.
// Only files in src/api/ may import this.
import type { Audience, College, FileItem, Profile } from '../types';

// Demo colleges. The real list lives in auth-svc (the College table); a student
// can only sign in with an email at one of these domains (or a subdomain of one).
export const MOCK_COLLEGES: College[] = [
  { id: 'c-nitm', name: 'National Institute of Technology Meghalaya', shortName: 'NIT Meghalaya', domain: 'nitm.ac.in' },
  { id: 'c-example', name: 'Example University', shortName: 'Example University', domain: 'example.edu' },
];

// Same rule as auth-svc CollegesService.findByEmail: "ravi@cse.nitm.ac.in" matches
// the college with domain "cse.nitm.ac.in" or "nitm.ac.in", the longest match winning.
export function findMockCollege(email: string): College | null {
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) return null;
  const matches = MOCK_COLLEGES.filter((c) => domain === c.domain || domain.endsWith(`.${c.domain}`));
  return matches.sort((a, b) => b.domain.length - a.domain.length)[0] ?? null;
}

export const ME_ID = 'u1';

// The sample student. Their college comes from the email they signed in with.
export const mockProfile: Omit<Profile, 'email' | 'college'> & { email: string } = {
  id: ME_ID,
  email: 't24cs001@nitm.ac.in',
  role: 'STUDENT',
  displayName: 'Priya Sharma',
  department: 'Computer Science and Engineering',
  programme: 'BTECH',
  semester: 3,
};

// The sample teacher, for trying teacher-only things (announcements, moderation).
// Sign in as "teacher@" + a demo college's domain, e.g. teacher@example.edu.
export const mockTeacher: typeof mockProfile = {
  id: 't1',
  email: 'teacher@nitm.ac.in',
  role: 'FACULTY',
  displayName: 'Dr. Kavita Rao',
  department: 'Computer Science and Engineering',
  programme: null,
  semester: null,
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

// The sample person behind the session: the teacher for "teacher@...", else the student.
// (Live mode has no mock session, so it is always the student there.)
export function mockUser(): typeof mockProfile {
  const local = mockSession.email?.split('@')[0];
  return local === 'teacher' ? mockTeacher : mockProfile;
}

// The signed-in student's college, or null when nobody is signed in.
export function currentCollege(): College | null {
  const email = mockSession.email;
  return email ? findMockCollege(email) : null;
}

const MB = 1024 * 1024;
const ALL: Audience = { programmes: [], yearOfStudy: null };

// Every file belongs to one college (like file-svc's collegeId).
export type MockFile = FileItem & { collegeId: string };

export const mockFiles: MockFile[] = [
  {
    id: 'f1', collegeId: 'c-nitm', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'DBMS 2024 end-sem paper', subject: 'DBMS', courseCode: 'CS301', year: 2024,
    originalName: 'dbms-2024-endsem.pdf', sizeBytes: 1.2 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'END_SEM', official: false, createdAt: '2026-12-10T10:15:00Z',
  },
  {
    id: 'f2', collegeId: 'c-nitm', ownerId: 'u2', ownerName: 'Arjun Das',
    title: 'Normalization notes (1NF to BCNF)', subject: 'DBMS', courseCode: 'CS301', year: 2025,
    originalName: 'normalization.pdf', sizeBytes: 2.4 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'NOTES', official: false, createdAt: '2026-12-12T08:40:00Z',
  },
  {
    id: 'f3', collegeId: 'c-nitm', ownerId: 'u3', ownerName: 'Meena Kharkongor',
    title: 'OS scheduling cheat sheet', subject: 'Operating Systems', courseCode: 'CS302', year: 2025,
    originalName: 'os-scheduling.pdf', sizeBytes: 0.5 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'NOTES', official: false, createdAt: '2026-12-14T16:05:00Z',
  },
  {
    id: 'f4', collegeId: 'c-nitm', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'My DSA lab record', subject: 'Data Structures', courseCode: 'CS201', year: 2025,
    originalName: 'dsa-lab.pdf', sizeBytes: 3.1 * MB, mimeType: 'application/pdf',
    visibility: 'PRIVATE', audience: ALL, status: 'READY', docType: 'OTHER', official: false, createdAt: '2026-12-15T11:20:00Z',
  },
  {
    id: 'f5', collegeId: 'c-nitm', ownerId: 'u2', ownerName: 'Arjun Das',
    title: 'Computer Networks 2023 mid-sem', subject: 'Computer Networks', courseCode: 'CS303', year: 2023,
    originalName: 'cn-2023-midsem.pdf', sizeBytes: 0.9 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: { programmes: ['MTECH', 'PHD'], yearOfStudy: null }, status: 'READY', docType: 'MID_SEM', official: false, createdAt: '2026-12-16T09:00:00Z',
  },
  {
    id: 'f6', collegeId: 'c-nitm', ownerId: 'u4', ownerName: 'Rohit Singh',
    title: 'Linear algebra problem set', subject: 'Mathematics', courseCode: 'MA201', year: 2024,
    originalName: 'linear-algebra.pdf', sizeBytes: 1.7 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: { programmes: ['BTECH'], yearOfStudy: 2 }, status: 'READY', docType: 'OTHER', official: false, createdAt: '2026-12-16T14:30:00Z',
  },
  {
    id: 'f7', collegeId: 'c-nitm', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'Trees and graphs summary', subject: 'Data Structures', courseCode: 'CS201', year: 2026,
    originalName: 'trees-graphs.pdf', sizeBytes: 0.8 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'NOTES', official: false, createdAt: '2026-12-17T19:45:00Z',
  },
  {
    id: 'f8', collegeId: 'c-nitm', ownerId: 'u1', ownerName: 'Priya Sharma',
    title: 'OS assignment 2 draft', subject: 'Operating Systems', courseCode: 'CS302', year: 2026,
    originalName: 'os-assignment2.docx', sizeBytes: 0.3 * MB,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    visibility: 'PRIVATE', audience: ALL, status: 'PENDING', docType: 'OTHER', official: false, createdAt: '2026-12-18T07:10:00Z',
  },
  {
    id: 'f9', collegeId: 'c-nitm', ownerId: 'u3', ownerName: 'Meena Kharkongor',
    title: 'Operating Systems 2025 end-sem paper', subject: 'Operating Systems', courseCode: 'CS302', year: 2025,
    originalName: 'os-2025-endsem.pdf', sizeBytes: 1.4 * MB, mimeType: 'application/pdf',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'END_SEM', official: false, createdAt: '2026-12-18T15:00:00Z',
  },
  // Shared by the course's teacher (mockTeacher, t1), so it counts as official material.
  {
    id: 'f10', collegeId: 'c-nitm', ownerId: 't1', ownerName: 'Dr. Kavita Rao',
    title: 'Unit 4: Indexing and B+ trees slides', subject: 'DBMS', courseCode: 'CS301', year: 2026,
    originalName: 'unit4-indexing.pptx', sizeBytes: 3.1 * MB,
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    visibility: 'PUBLIC', audience: ALL, status: 'READY', docType: 'NOTES', official: true, createdAt: '2026-12-19T09:00:00Z',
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
  ['f9', 6],
]);
export const mockDownloadedByMe = new Set<string>();
