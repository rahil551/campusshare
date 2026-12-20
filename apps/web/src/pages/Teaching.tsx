import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { listCourses } from '../api/courses';
import { LIVE } from '../api/mode';
import LoadError from '../components/LoadError';
import { ArrowRightIcon, CalendarIcon, MessageIcon, PinIcon, UploadIcon } from '../components/icons';
import { daysUntil, formatExamDate, formatTime } from '../exams';
import { useThreads } from '../features/discussions/api';
import { NEW_POST_PATH } from '../features/discussions/prefill';
import { timeAgo } from '../format';
import type { Profile, ThreadSummary } from '../types';
import { ui } from '../ui';

const label = 'flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider';

export default function Teaching({ profile, greeting, date }: { profile: Profile; greeting: string; date: string }) {
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses });
  const [params, setParams] = useSearchParams();
  const mine = courses.data?.filter((item) => item.canManage) ?? [];
  const course = mine.find((item) => item.code === params.get('course')) ?? mine[0];

  if (courses.isPending) return <div className={`h-64 ${ui.skeleton}`} aria-label="Loading courses" aria-busy="true" />;
  if (courses.isError) return <LoadError onRetry={() => courses.refetch()} />;

  const exam = course?.exam && daysUntil(course.exam) >= 0 ? course.exam : null;
  const path = course && `/courses/${course.code}`;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`${label} text-muted`}>{profile.college.shortName} · {LIVE ? 'Teaching' : 'Faculty demo'}</p>
        <p className="text-sm font-bold">{date}</p>
      </div>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight wrap-anywhere sm:text-[38px]">{greeting}, {profile.displayName}</h1>
      {!course ? (
        <div className={`mt-8 p-6 ${ui.card}`}>
          <h2 className="text-xl font-bold">No courses assigned yet</h2>
          <p className={ui.lead}>Your courses will appear here when your college assigns them.</p>
          <Link to="/courses" className={`mt-5 ${ui.primary}`}>Browse courses</Link>
        </div>
      ) : (
        <>
          {mine.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Select course" role="group">
              {mine.map((item) => (
                <button key={item.code} aria-pressed={course.code === item.code}
                  className={course.code === item.code ? ui.primary : ui.outline}
                  onClick={() => setParams({ course: item.code })}>{item.code}</button>
              ))}
            </div>
          )}
          <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="flex flex-col rounded-[28px] border-[1.5px] border-ink bg-mint p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold">
                <span className="rounded-full bg-ink px-3 py-1 text-white">{course.code}</span>
                {course.studentCount !== null && <span>{course.studentCount} students</span>}
                <span>{course.fileCount} shared {course.fileCount === 1 ? 'file' : 'files'}</span>
              </div>
              <h2 className="mt-5 mb-7 text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">
                <Link to={path} className={`hover:underline ${ui.focus}`}>{course.name} <ArrowRightIcon className="inline h-6 w-6" /></Link>
              </h2>
              <div className="mt-auto flex flex-wrap gap-2">
                <Link to={NEW_POST_PATH} state={{ courseCode: course.code, kind: 'ANNOUNCEMENT' }} className={ui.primary}>
                  <PinIcon className="size-4" />Post announcement
                </Link>
                <Link to={`/upload?${new URLSearchParams({ course: course.code, subject: course.subject })}`} className={ui.outline}>
                  <UploadIcon className="size-4" />Upload material
                </Link>
              </div>
            </section>
            <section className="flex flex-col items-start rounded-[28px] bg-ink p-5 text-white sm:p-7">
              <h2 className={`${label} text-mint`}><CalendarIcon className="size-5" />{exam ? exam.kind === 'END_SEM' ? 'End-sem exam' : 'Mid-sem exam' : 'Next exam'}</h2>
              <p className="mt-5 text-3xl font-extrabold tracking-tight">{exam ? formatExamDate(exam.date) : 'No exam scheduled'}</p>
              <p className="mt-1 mb-5 text-white/80">{exam ? [formatTime(exam.time), exam.room].filter(Boolean).join(' · ') : 'Share the date, room and syllabus with students.'}</p>
              <Link to={`${path}?tab=exam`} className={`${ui.buttonSmall} mt-auto bg-white text-ink hover:bg-mint focus-visible:outline-white`}>
                {exam ? 'Manage exam' : 'Set exam'} <ArrowRightIcon className="size-4" />
              </Link>
            </section>
            <CourseActivity key={course.code} code={course.code} />
          </div>
        </>
      )}
    </div>
  );
}

function CourseActivity({ code }: { code: string }) {
  const threads = useThreads({ courseCode: code });
  if (threads.isPending) return <div className={`h-40 lg:col-span-2 ${ui.skeleton}`} aria-busy="true" />;
  if (threads.isError) return <LoadError onRetry={() => threads.refetch()} />;
  const questions = threads.data.filter((t) => t.kind === 'DISCUSSION' && t.author.role === 'STUDENT');
  const notices = threads.data.filter((t) => t.kind === 'ANNOUNCEMENT').sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <ActivityList code={code} items={questions} />
      <ActivityList code={code} items={notices} announcements />
    </>
  );
}

function ActivityList({ code, items, announcements }: { code: string; items: ThreadSummary[]; announcements?: boolean }) {
  const Icon = announcements ? PinIcon : MessageIcon;
  return (
    <section className={`rounded-[28px] border-[1.5px] border-ink p-5 sm:p-7 ${announcements ? 'bg-pink' : 'bg-white'}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><Icon className="size-5" />{announcements ? 'Announcements' : 'Student discussions'}</h2>
        <Link className={`${ui.link} inline-flex min-h-11 items-center text-sm`} to={`/courses/${code}?tab=${announcements ? 'announcements' : 'discussions'}`}>View all</Link>
      </div>
      {!items.length && <p className="mt-4">No {announcements ? 'announcements' : 'student discussions'} yet for {code}.</p>}
      <ul className="divide-y divide-ink/15">
        {items.slice(0, 3).map((t) => (
          <li key={t.id}>
            <Link to={`/discuss/${t.id}`} className={`group block rounded-lg py-4 wrap-anywhere ${ui.focus}`}>
              <p className="text-lg leading-snug font-bold group-hover:underline">{t.title}</p>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed">{t.excerpt}</p>
              <p className="mt-4 text-sm text-ink/75">{t.author.name} · {timeAgo(t.createdAt)} · <strong>{t.replyCount === 0 ? 'No replies yet' : t.replyCount === 1 ? '1 reply' : `${t.replyCount} replies`}</strong></p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
