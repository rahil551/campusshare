// Courses for the course page. Mock for now; later the BFF.
import type { Course } from '../types';
import { UnauthorizedError } from './errors';
import { demoCollege, listCourseFiles } from './files';
import { mockCourses } from './mockCourses';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

// Later: GET /api/courses/:code (404 when the student's college has no such course).
// A course without a record yet, but with files, still gets a page built from its files:
// the code, and the subject of its files. Nothing else is guessed.
export async function getCourse(code: string): Promise<Course | null> {
  await delay(200);
  const college = demoCollege();
  if (!college) throw new UnauthorizedError();
  const wanted = code.trim().toUpperCase();
  if (!COURSE_CODE.test(wanted)) return null;

  const record = mockCourses.find((c) => c.collegeId === college.id && c.code === wanted);
  if (record) {
    const { collegeId: _collegeId, ...course } = record;
    return course;
  }

  const files = await listCourseFiles(wanted);
  if (files.length === 0) return null;
  return {
    code: wanted,
    name: wanted,
    subject: files[0].subject,
    programme: null,
    yearOfStudy: null,
    teacher: null,
    studentCount: null,
    exam: null,
  };
}
