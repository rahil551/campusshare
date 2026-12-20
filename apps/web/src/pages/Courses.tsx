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

const EXAM_KIND = { END_SEM: 'End-sem', MID_SEM: 'Mid-sem' } as const;

function inDays(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

const chip = (selected: boolean) =>
  `flex min-h-11 items-center rounded-full border-[1.5px] border-ink px-4 text-sm font-bold whitespace-nowrap transition-colors ${ui.focus} ${
    selected ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist'
  }`;

// Every course at the student's college, each opening its course page.
export default function Courses() {
  const collegeName = useCollegeName();
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses });
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const search = useDebouncedValue(q.trim().toLowerCase());

  // "My year" needs the student's programme and semester from Profile.
  const programme = me.data?.programme ?? null;
  const year = me.data?.semester ? yearOfStudy(me.data.semester) : null;
  const canFilterMine = programme !== null && year !== null;
  const myYearLabel = canFilterMine ? `${programmeLabel(programme)} ${ordinal(year)} year` : '';

  const all = courses.data ?? [];
  const shown = all.filter(
    (c) =>
      (!search ||
        c.code.toLowerCase().includes(search) ||
        c.name.toLowerCase().includes(search) ||
        (c.teacher ?? '').toLowerCase().includes(search)) &&
      (!mine || !canFilterMine || (c.programme === programme && c.yearOfStudy === year)),
  );
  const filtered = Boolean(search) || (mine && canFilterMine);

  function clear() {
    setQ('');
    setMine(false);
  }

  return (
    <div>
      <PageHeader title="Courses" description={`Every course at ${collegeName}, with its files, discussions and exam.`} />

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
        {canFilterMine && (
          <div role="group" aria-label="Which courses" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!mine} onClick={() => setMine(false)} className={chip(!mine)}>
              All courses
            </button>
            <button type="button" aria-pressed={mine} onClick={() => setMine(true)} className={chip(mine)}>
              My year: {myYearLabel}
            </button>
          </div>
        )}
      </form>

      <div className="mt-6 flex min-h-6 items-center justify-between gap-3">
        {courses.isSuccess && (
          <p className="text-sm font-bold" aria-live="polite">
            {shown.length} {shown.length === 1 ? 'course' : 'courses'}
          </p>
        )}
        {filtered && (
          <button type="button" onClick={clear} className={`text-sm ${ui.link}`}>
            Clear filters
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
                  Clear filters
                </button>
              }
            >
              Try another code, name or teacher.
            </EmptyState>
          ) : (
            <EmptyState icon={<BookIcon className="h-6 w-6" />} title="No courses yet">
              Courses appear here once your college adds them or students share files for them.
            </EmptyState>
          )
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => (
              <li key={c.code}>
                <CourseCard course={c} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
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
