import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { listCourses } from '../api/courses';
import type { CourseSummary } from '../api/courses';
import { getMe } from '../api/me';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import LoadError from '../components/LoadError';
import { BookIcon, CalendarIcon, FileIcon, MessageIcon, SearchIcon, UserIcon } from '../components/icons';
import { ordinal, programmeLabel, yearOfStudy } from '../audience';
import { daysUntil, formatExamDate } from '../exams';
import { useCollegeName } from '../college';
import { useDebouncedValue } from '../hooks';
import { subjectTone } from '../styles';
import { ui } from '../ui';
import { isTeacher } from '../roles';

const EXAM_KIND = { END_SEM: 'End-sem', MID_SEM: 'Mid-sem' } as const;

function inDays(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

// Students: the courses for their own programme and year (every course until Profile has them).
// Teachers: "Courses you teach" first, then every other course.
export default function Courses() {
  const collegeName = useCollegeName();
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses });
  const [q, setQ] = useState('');
  const search = useDebouncedValue(q.trim().toLowerCase());

  // The student's programme and year of study, from Profile.
  const programme = me.data?.programme ?? null;
  const year = me.data?.semester ? yearOfStudy(me.data.semester) : null;
  const teacher = isTeacher(me.data?.role);
  const known = !teacher && programme !== null && year !== null;
  const myYearLabel = known ? `${programmeLabel(programme)} ${ordinal(year)} year` : '';

  const all = courses.data ?? [];
  const shown = all.filter(
    (c) =>
      (!search ||
        c.code.toLowerCase().includes(search) ||
        c.name.toLowerCase().includes(search) ||
        (c.teacher ?? '').toLowerCase().includes(search)) &&
      (!known || (c.programme === programme && c.yearOfStudy === year)),
  );
  const filtered = Boolean(search);
  const teaching = teacher ? shown.filter((c) => c.taughtByMe) : [];
  const others = teacher ? shown.filter((c) => !c.taughtByMe) : shown;

  function clear() {
    setQ('');
  }

  return (
    <div>
      <PageHeader
        title="Courses"
        description={
          teacher
            ? `The courses you teach at ${collegeName}, and every other course.`
            : known
              ? `Your ${myYearLabel} courses at ${collegeName}, with their files, discussions and exams.`
              : `Every course at ${collegeName}, with its files, discussions and exam.`
        }
      />

      {me.isSuccess && !known && me.data.role === 'STUDENT' && (
        <p className="mt-4 rounded-[20px] border-[1.5px] border-ink bg-mist px-4 py-3 text-sm">
          Set your programme and semester in{' '}
          <Link to="/profile" className={ui.link}>
            Profile
          </Link>{' '}
          to see only your courses.
        </p>
      )}

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 space-y-4">
        <div className="relative">
          <label htmlFor="course-q" className="sr-only">
            Search courses by code, name or teacher
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" />
          <input
            id="course-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by code, name or teacher"
            className={`${ui.inputBase} min-h-13 rounded-full py-3 pr-5 pl-12 text-base sm:text-[17px]`}
          />
        </div>
      </form>

      <div className="mt-6 flex min-h-6 items-center justify-between gap-3">
        {courses.isSuccess && (
          <p className="text-sm font-bold" aria-live="polite">
            {shown.length} {shown.length === 1 ? 'course' : 'courses'}
          </p>
        )}
        {filtered && (
          <button type="button" onClick={clear} className={`text-sm ${ui.link}`}>
            Clear search
          </button>
        )}
      </div>

      <div className="mt-4">
        {courses.isPending ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading courses">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`h-52 ${ui.skeleton}`} />
            ))}
          </div>
        ) : courses.isError ? (
          <LoadError onRetry={() => courses.refetch()} />
        ) : shown.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title="No courses match"
              action={
                <button type="button" onClick={clear} className={ui.outline}>
                  Clear search
                </button>
              }
            >
              Try another code, name or teacher.
            </EmptyState>
          ) : (
            <EmptyState icon={<BookIcon className="h-6 w-6" />} title={known ? `No ${myYearLabel} courses yet` : 'No courses yet'}>
              {known
                ? 'Courses for your year appear here once your college adds them. Check your programme and semester in Profile.'
                : 'Courses appear here once your college adds them or students share files for them.'}
            </EmptyState>
          )
        ) : teacher ? (
          <div className="space-y-10">
            <section aria-labelledby="teaching-title">
              <h2 id="teaching-title" className="text-xl font-extrabold">
                Courses you teach
              </h2>
              {teaching.length > 0 ? (
                <CourseGrid courses={teaching} className="mt-4" />
              ) : (
                <p className="mt-2 text-muted">
                  {filtered ? 'None of your courses match.' : 'No courses list you as their teacher yet.'}
                </p>
              )}
            </section>
            {others.length > 0 && (
              <section aria-labelledby="other-courses-title">
                <h2 id="other-courses-title" className="text-xl font-extrabold">
                  Other courses
                </h2>
                <CourseGrid courses={others} className="mt-4" />
              </section>
            )}
          </div>
        ) : (
          <CourseGrid courses={shown} />
        )}
      </div>
    </div>
  );
}

function CourseGrid({ courses, className = '' }: { courses: CourseSummary[]; className?: string }) {
  return (
    <ul className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {courses.map((c) => (
        <li key={c.code}>
          <CourseCard course={c} />
        </li>
      ))}
    </ul>
  );
}

function CourseCard({ course: c }: { course: CourseSummary }) {
  const tone = subjectTone(c.subject);
  const days = c.exam ? daysUntil(c.exam) : -1;
  const group = [c.programme && programmeLabel(c.programme), c.yearOfStudy && `${ordinal(c.yearOfStudy)} year`]
    .filter(Boolean)
    .join(' ');

  return (
    <Link
      to={`/courses/${c.code}`}
      className={`flex h-full flex-col overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${ui.focus}`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-ink px-4 py-3 ${tone.bg} ${tone.text}`}>
        <span className={`truncate rounded-full px-2.5 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>{c.subject}</span>
        {c.exam && days >= 0 && (
          <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-ink bg-white px-2.5 py-0.5 text-xs font-bold text-ink">
            <CalendarIcon className="h-3.5 w-3.5" />
            {EXAM_KIND[c.exam.kind]} {inDays(days)}
            <span className="sr-only">, {formatExamDate(c.exam.date)}</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[13px] font-bold text-muted">{[c.code, group].filter(Boolean).join(' · ')}</p>
        {c.name !== c.code && <h2 className="mt-1 text-lg leading-snug font-extrabold wrap-anywhere">{c.name}</h2>}
        {c.teacher && (
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            <UserIcon className="h-4 w-4" />
            {c.teacher}
          </p>
        )}
        <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t-[1.5px] border-mist pt-3 text-[13px] font-bold">
          <span className="flex items-center gap-1.5">
            <FileIcon className="h-4 w-4" />
            {c.fileCount} {c.fileCount === 1 ? 'file' : 'files'}
          </span>
          <span className="flex items-center gap-1.5">
            <MessageIcon className="h-4 w-4" />
            {c.discussionCount} {c.discussionCount === 1 ? 'discussion' : 'discussions'}
          </span>
        </p>
      </div>
    </Link>
  );
}
