// Sample courses for the course page, until the backend has a courses table.
// Only files in src/api/ may import this. Like the other mock data, these are
// examples for the demo colleges, not real timetables.
import type { Course } from '../types';

// teacherId: the user id of the course's teacher (mock.ts / mockDiscussions.ts people).
export type MockCourse = Omit<Course, 'taughtByMe' | 'canManage'> & { collegeId: string; teacherId: string | null };

const C = 'c-nitm';

export const mockCourses: MockCourse[] = [
  {
    collegeId: C,
    code: 'CS301',
    name: 'Database Management Systems',
    subject: 'DBMS',
    programme: 'BTECH',
    yearOfStudy: 2,
    teacher: 'Dr. Kavita Rao',
    teacherId: 't1',
    studentCount: 64,
    // Matches the teacher's syllabus announcement in mockDiscussions.ts.
    exam: {
      kind: 'END_SEM',
      date: '2026-12-25',
      time: '09:30',
      room: 'LH-2',
      notes: 'Units 1 to 5. Transactions (unit 6) not asked. 3 hours, 100 marks.',
    },
  },
  {
    collegeId: C,
    code: 'CS302',
    name: 'Operating Systems',
    subject: 'Operating Systems',
    programme: 'BTECH',
    yearOfStudy: 2,
    teacher: null,
    teacherId: null,
    studentCount: null,
    exam: null,
  },
  {
    collegeId: C,
    code: 'CS303',
    name: 'Computer Networks',
    subject: 'Computer Networks',
    programme: 'BTECH',
    yearOfStudy: 2,
    teacher: 'Prof. Sunita Nair',
    teacherId: 't2',
    studentCount: null,
    exam: null,
  },
  {
    collegeId: C,
    code: 'CS201',
    name: 'Data Structures',
    subject: 'Data Structures',
    programme: 'BTECH',
    yearOfStudy: 1,
    teacher: null,
    teacherId: null,
    studentCount: null,
    exam: null,
  },
  {
    collegeId: C,
    code: 'MA201',
    name: 'Linear Algebra',
    subject: 'Mathematics',
    programme: 'BTECH',
    yearOfStudy: 2,
    teacher: null,
    teacherId: null,
    studentCount: null,
    exam: null,
  },
];
