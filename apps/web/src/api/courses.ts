// Courses for the Courses list and the course page. Mock for now; later the BFF.
import type { Course } from '../types';
import { localDate } from '../localList';
import { UnauthorizedError } from './errors';
import { demoCollege, listCourseFiles, listPublicFiles } from './files';
import { mockCourses } from './mockCourses';
import { mockThreads } from './mockDiscussions';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

// A course in the list, with what students can find there.
export type CourseSummary = Course & {
  fileCount: number; // files the student can see
  discussionCount: number; // discussions (not announcements)
};

function collegeId(): string {
  const college = demoCollege();
  if (!college) throw new UnauthorizedError();
  return college.id;
}

function recordFor(college: string, code: string): Course | null {
  const record = mockCourses.find((c) => c.collegeId === college && c.code === code);
  if (!record) return null;
  const { collegeId: _collegeId, ...course } = record;
  return course;
}

// A course without a record yet, but with files: the code, and the subject of its files.
// Nothing else is guessed.
function fromFiles(code: string, subject: string): Course {
  return { code, name: code, subject, programme: null, yearOfStudy: null, teacher: null, studentCount: null, exam: null };
}

// Later: GET /api/courses/:code (404 when the student's college has no such course).
export async function getCourse(code: string): Promise<Course | null> {
  await delay(200);
  const college = collegeId();
  const wanted = code.trim().toUpperCase();
  if (!COURSE_CODE.test(wanted)) return null;

  const record = recordFor(college, wanted);
  if (record) return record;

  const files = await listCourseFiles(wanted);
  return files.length > 0 ? fromFiles(wanted, files[0].subject) : null;
}

// Later: GET /api/courses
// Every course at the student's college: the ones on record, plus any course code that has
// files the student can see. Courses with an exam coming up come first (soonest first),
// then the rest by code.
export async function listCourses(): Promise<CourseSummary[]> {
  const college = collegeId();
  const [files] = await Promise.all([listPublicFiles({}), delay(200)]);

  const fileCounts = new Map<string, number>();
  const subjects = new Map<string, string>();
  for (const f of files) {
    fileCounts.set(f.courseCode, (fileCounts.get(f.courseCode) ?? 0) + 1);
    if (!subjects.has(f.courseCode)) subjects.set(f.courseCode, f.subject);
  }

  const discussionCounts = new Map<string, number>();
  for (const t of mockThreads) {
    if (t.collegeId !== college || !t.courseCode || t.kind === 'ANNOUNCEMENT') continue;
    discussionCounts.set(t.courseCode, (discussionCounts.get(t.courseCode) ?? 0) + 1);
  }

  const codes = new Set([
    ...mockCourses.filter((c) => c.collegeId === college).map((c) => c.code),
    ...fileCounts.keys(),
  ]);

  const today = localDate(); // the student's own date, not UTC
  const examKey = (c: Course) => (c.exam && c.exam.date >= today ? c.exam.date : '9999');

  return [...codes]
    .map((code) => ({
      ...(recordFor(college, code) ?? fromFiles(code, subjects.get(code) ?? 'Other')),
      fileCount: fileCounts.get(code) ?? 0,
      discussionCount: discussionCounts.get(code) ?? 0,
    }))
    .sort((a, b) => examKey(a).localeCompare(examKey(b)) || a.code.localeCompare(b.code));
}
