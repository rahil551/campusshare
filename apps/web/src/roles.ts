import type { Role } from './types';

// Teachers (and admins) teach courses: they post announcements, set a course's exam
// and share official material. Staff get a badge but no teaching rights.
export function isTeacher(role: Role | null | undefined): boolean {
  return role === 'FACULTY' || role === 'ADMIN';
}
