// Courses for the Courses list and the course page. Mock for now; later the BFF.
import type { Course, CourseExam } from '../types';
import { localDate } from '../localList';
import { isTeacher } from '../roles';
import { UnauthorizedError } from './errors';
import { demoCollege, listCourseFiles, listPublicFiles } from './files';
import { mockUser } from './mock';
import { mockCourses } from './mockCourses';
import type { MockCourse } from './mockCourses';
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

// 400 bad input, 403 not allowed, 404 no such course at the college.
export class CourseError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'CourseError';
    this.status = status;
  }
}

function findRecord(college: string, code: string): MockCourse | undefined {
  return mockCourses.find((c) => c.collegeId === college && c.code === code);
}

// The course as the signed-in person sees it. Like a server, it decides here who may
// manage it: its own teacher, or an admin. Never trusted from the browser.
function present(record: MockCourse): Course {
  const { collegeId: _collegeId, teacherId, ...course } = record;
  const viewer = mockUser();
  const taughtByMe = teacherId !== null && teacherId === viewer.id;
  return { ...course, taughtByMe, canManage: taughtByMe || viewer.role === 'ADMIN' };
}

function recordFor(college: string, code: string): Course | null {
  const record = findRecord(college, code);
  return record ? present(record) : null;
}

// The codes of the courses the signed-in teacher may post announcements for.
export function manageableCourseCodes(): Set<string> {
  const college = collegeId();
  const viewer = mockUser();
  if (!isTeacher(viewer.role)) return new Set();
  return new Set(
    mockCourses
      .filter((c) => c.collegeId === college && (viewer.role === 'ADMIN' || c.teacherId === viewer.id))
      .map((c) => c.code),
  );
}

// A course without a record yet, but with files: the code, and the subject of its files.
// Nothing else is guessed.
function fromFiles(code: string, subject: string): Course {
  return {
    code,
    name: code,
    subject,
    programme: null,
    yearOfStudy: null,
    teacher: null,
    studentCount: null,
    exam: null,
    taughtByMe: false,
    canManage: false,
  };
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

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const EXAM_ROOM_MAX = 40;
export const EXAM_NOTES_MAX = 300;

// Later: PUT /api/courses/:code/exam with the exam, or DELETE to clear it.
// Only the course's teacher (or an admin) may change it.
export async function setCourseExam(code: string, exam: CourseExam | null): Promise<Course> {
  await delay(300);
  const record = findRecord(collegeId(), code.trim().toUpperCase());
  if (!record) throw new CourseError(404, 'This course has no record yet, so its exam can’t be set.');
  if (!present(record).canManage) throw new CourseError(403, 'Only the course’s teacher can change its exam.');

  if (exam) {
    if (exam.kind !== 'END_SEM' && exam.kind !== 'MID_SEM') throw new CourseError(400, 'Pick end-sem or mid-sem.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(exam.date) || Number.isNaN(Date.parse(exam.date))) {
      throw new CourseError(400, 'Pick the date.');
    }
    if (exam.time && !TIME.test(exam.time)) throw new CourseError(400, 'Use a time like 09:30.');
    const room = exam.room.trim();
    const notes = exam.notes.trim();
    if (room.length > EXAM_ROOM_MAX) throw new CourseError(400, `Keep the room under ${EXAM_ROOM_MAX} characters.`);
    if (notes.length > EXAM_NOTES_MAX) throw new CourseError(400, `Keep the notes under ${EXAM_NOTES_MAX} characters.`);
    record.exam = { kind: exam.kind, date: exam.date, time: exam.time, room, notes };
  } else {
    record.exam = null;
  }
  return present(record);
}
