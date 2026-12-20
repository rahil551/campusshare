import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getCourse } from '../api/courses';
import { listCourseFiles } from '../api/files';
import { useThreads } from '../features/discussions/api';
import { chipBase, KIND } from '../features/discussions/labels';
import { NEW_POST_PATH } from '../features/discussions/prefill';
import type { NewPostPrefill } from '../features/discussions/prefill';
import LoadError from '../components/LoadError';
import ReviseButton from '../components/ReviseButton';
import { ArrowLeftIcon, CalendarIcon, FileIcon, FireIcon, MessageIcon, PinIcon, PlusIcon, UploadIcon, UserIcon, UsersIcon } from '../components/icons';
import NotFound from './NotFound';
import { daysUntil, formatExamDate, formatTime } from '../exams';
import { formatSize, timeAgo } from '../format';
import { ordinal, programmeLabel } from '../audience';
import { fileKind, subjectTone } from '../styles';
import { ui } from '../ui';
import type { Course, CourseExam, CrunchItem, ThreadSummary } from '../types';

type Tab = 'files' | 'discussions' | 'announcements' | 'exam';

const TABS: { value: Tab; label: string }[] = [
  { value: 'files', label: 'Files' },
  { value: 'discussions', label: 'Discussions' },
  { value: 'announcements', label: 'Announcements' },
  { value: 'exam', label: 'Exam info' },
];

const EXAM_KIND: Record<CourseExam['kind'], string> = { END_SEM: 'End-sem', MID_SEM: 'Mid-sem' };

function inDays(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

// "Fri 25 Dec · 9:30 AM · LH-2"
function examWhen(exam: CourseExam): string {
  return [formatExamDate(exam.date), formatTime(exam.time), exam.room].filter(Boolean).join(' · ');
}

// The course page: what's shared, discussed and announced for one course, and its exam.
export default function CoursePage() {
  const { code = '' } = useParams();
  const wanted = code.toUpperCase();
  const [tab, setTab] = useState<Tab>('files');
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ files: null, discussions: null, announcements: null, exam: null });

  const course = useQuery({ queryKey: ['courses', wanted], queryFn: () => getCourse(wanted) });
  const files = useQuery({
    queryKey: ['files', 'course', wanted],
    queryFn: () => listCourseFiles(wanted),
    enabled: !!course.data,
  });
  const threads = useThreads({ courseCode: wanted });

  if (course.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading course">
        <div className="h-56 rounded-[28px] bg-mist motion-safe:animate-pulse" />
        <div className={`mt-6 h-80 ${ui.skeleton}`} />
      </div>
    );
  }
  if (course.isError) return <LoadError onRetry={() => course.refetch()} />;
  if (!course.data) return <NotFound />;

  const c = course.data;
  const all = threads.data ?? [];
  const discussions = all.filter((t) => t.kind !== 'ANNOUNCEMENT');
  const announcements = all.filter((t) => t.kind === 'ANNOUNCEMENT');
  const examUpcoming = c.exam !== null && daysUntil(c.exam) >= 0;

  // Arrow keys move between tabs (and select them), as screen-reader users expect.
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.findIndex((t) => t.value === tab);
    const move = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const jump = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
    if (!move && jump === null) return;
    e.preventDefault();
    const next = TABS[jump ?? (i + move + TABS.length) % TABS.length].value;
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      <Link to="/library" className={`inline-flex min-h-11 items-center gap-2 text-sm ${ui.link}`}>
        <ArrowLeftIcon className="h-4 w-4" />
        Library
      </Link>

      <CourseHeader course={c} fileCount={files.data?.length ?? null} discussionCount={threads.data ? discussions.length : null} />

      <div
        role="tablist"
        aria-label="Course sections"
        className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
      >
        {TABS.map((t) => (
          <button
            key={t.value}
            ref={(el) => {
              tabRefs.current[t.value] = el;
            }}
            id={`course-tab-${t.value}`}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            aria-controls="course-panel"
            tabIndex={tab === t.value ? 0 : -1}
            onClick={() => setTab(t.value)}
            onKeyDown={onTabKey}
            className={`flex min-h-11 items-center rounded-full border-[1.5px] border-ink px-5 text-sm font-bold whitespace-nowrap transition-colors ${ui.focus} ${
              tab === t.value ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <section
          id="course-panel"
          role="tabpanel"
          aria-labelledby={`course-tab-${tab}`}
          tabIndex={0}
          className={`p-5 sm:p-6 ${ui.card} ${ui.focus}`}
        >
          <h2 className="text-xl font-extrabold">{TABS.find((t) => t.value === tab)?.label}</h2>
          <div className="mt-4">
            {tab === 'files' && <FilesTab code={c.code} query={files} />}
            {tab === 'discussions' && (
              <ThreadsTab
                code={c.code}
                items={discussions}
                pending={threads.isPending}
                failed={threads.isError}
                onRetry={() => threads.refetch()}
                empty={`No discussions for ${c.code} yet.`}
                newPost
              />
            )}
            {tab === 'announcements' && (
              <ThreadsTab
                code={c.code}
                items={announcements}
                pending={threads.isPending}
                failed={threads.isError}
                onRetry={() => threads.refetch()}
                empty={`No announcements for ${c.code} yet.`}
              />
            )}
            {tab === 'exam' && <ExamTab course={c} />}
          </div>
        </section>

        <aside className="space-y-5" aria-label="At a glance">
          {examUpcoming && c.exam && (
            <section aria-labelledby="exam-card-title" className="rounded-[28px] border-[1.5px] border-ink bg-ink p-6 text-white">
              <h2 id="exam-card-title" className="text-[13px] font-bold tracking-wider text-white/70 uppercase">
                {EXAM_KIND[c.exam.kind]} exam
              </h2>
              <p className="mt-2 text-xl leading-snug font-extrabold tabular-nums">{examWhen(c.exam)}</p>
              {c.exam.notes && <p className="mt-2 text-white/85">{c.exam.notes}</p>}
            </section>
          )}
          {announcements[0] && <SideThread thread={announcements[0]} tone="announcement" />}
          {discussions[0] && <SideThread thread={discussions[0]} tone="discussion" />}
        </aside>
      </div>
    </div>
  );
}

function CourseHeader({
  course: c,
  fileCount,
  discussionCount,
}: {
  course: Course;
  fileCount: number | null;
  discussionCount: number | null;
}) {
  const tone = subjectTone(c.subject);
  // "CS301 · B.Tech 2nd year"
  const group = [c.programme && programmeLabel(c.programme), c.yearOfStudy && `${ordinal(c.yearOfStudy)} year`]
    .filter(Boolean)
    .join(' ');
  const who = [c.code, group].filter(Boolean).join(' · ');
  const days = c.exam ? daysUntil(c.exam) : -1;

  return (
    <header className={`mt-2 rounded-[28px] border-[1.5px] border-ink p-6 sm:p-8 ${tone.bg} ${tone.text}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>{c.subject}</span>
        {c.exam && days >= 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-[13px] font-bold text-ink tabular-nums">
            <CalendarIcon className="h-4 w-4" />
            {EXAM_KIND[c.exam.kind]} {inDays(days)} · {formatExamDate(c.exam.date)}
          </span>
        )}
      </div>
      {c.name !== c.code && (
        <p className="mt-6 text-[13px] font-extrabold tracking-wider uppercase opacity-90">{who}</p>
      )}
      <h1 className={`${c.name !== c.code ? 'mt-1.5' : 'mt-6'} text-[30px] leading-[1.06] font-extrabold tracking-tight wrap-anywhere sm:text-[40px]`}>
        {c.name}
      </h1>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-bold tabular-nums">
        {c.teacher && (
          <li className="flex items-center gap-1.5">
            <UserIcon className="h-4 w-4" />
            {c.teacher}
          </li>
        )}
        {fileCount !== null && (
          <li className="flex items-center gap-1.5">
            <FileIcon className="h-4 w-4" />
            {fileCount} {fileCount === 1 ? 'file' : 'files'}
          </li>
        )}
        {discussionCount !== null && (
          <li className="flex items-center gap-1.5">
            <MessageIcon className="h-4 w-4" />
            {discussionCount} {discussionCount === 1 ? 'discussion' : 'discussions'}
          </li>
        )}
        {c.studentCount !== null && (
          <li className="flex items-center gap-1.5">
            <UsersIcon className="h-4 w-4" />
            {c.studentCount} students
          </li>
        )}
      </ul>
    </header>
  );
}

function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[20px] border-[1.5px] border-dashed border-ink bg-mist/60 p-6 text-center">
      <p className="text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function FilesTab({
  code,
  query,
}: {
  code: string;
  query: { data?: CrunchItem[]; isPending: boolean; isError: boolean; refetch: () => unknown };
}) {
  if (query.isPending) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading files">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={`h-16 ${ui.skeleton}`} />
        ))}
      </div>
    );
  }
  if (query.isError) return <LoadError onRetry={() => query.refetch()} />;
  const files = query.data ?? [];
  if (files.length === 0) {
    return (
      <Empty
        action={
          <Link to="/upload" className={ui.primary}>
            <UploadIcon className="h-5 w-5" />
            Upload one
          </Link>
        }
      >
        Nobody has shared a file for {code} yet.
      </Empty>
    );
  }
  return (
    <ul className="divide-y-[1.5px] divide-mist border-t-[1.5px] border-mist">
      {files.map((f) => {
        const tone = subjectTone(f.subject);
        return (
          <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
            <span
              className={`shrink-0 rounded-full border-[1.5px] border-ink px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider ${tone.bg} ${tone.text}`}
            >
              {fileKind(f)}
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <Link to={`/files/${f.id}`} className={`rounded font-extrabold wrap-anywhere hover:underline ${ui.focus}`}>
                {f.title}
              </Link>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                <span>{f.ownerName}</span>
                <span aria-hidden="true">·</span>
                <span>{formatSize(f.sizeBytes)}</span>
                {f.downloads > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 font-bold text-pink-ink tabular-nums">
                      <FireIcon className="h-3.5 w-3.5" />
                      {f.downloads} this week
                    </span>
                  </>
                )}
              </p>
            </div>
            <ReviseButton file={f} />
          </li>
        );
      })}
    </ul>
  );
}

function ThreadsTab({
  code,
  items,
  pending,
  failed,
  onRetry,
  empty,
  newPost = false,
}: {
  code: string;
  items: ThreadSummary[];
  pending: boolean;
  failed: boolean;
  onRetry: () => void;
  empty: string;
  newPost?: boolean;
}) {
  const prefill: NewPostPrefill = { courseCode: code };
  const startLink = newPost ? (
    <Link to={NEW_POST_PATH} state={prefill} className={ui.outline}>
      <PlusIcon className="h-5 w-5" />
      New post for {code}
    </Link>
  ) : undefined;

  if (pending) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading posts">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={`h-16 ${ui.skeleton}`} />
        ))}
      </div>
    );
  }
  if (failed) return <LoadError onRetry={onRetry} />;
  if (items.length === 0) return <Empty action={startLink}>{empty}</Empty>;
  return (
    <>
      <ul className="divide-y-[1.5px] divide-mist border-t-[1.5px] border-mist">
        {items.map((t) => (
          <li key={t.id} className="py-4">
            <span className={`${chipBase} ${KIND[t.kind].chip}`}>{KIND[t.kind].label}</span>
            <p className="mt-2">
              <Link to={`/discuss/${t.id}`} className={`rounded font-extrabold wrap-anywhere hover:underline ${ui.focus}`}>
                {t.title}
              </Link>
            </p>
            <p className="mt-0.5 text-[13px] text-muted tabular-nums">
              {t.author.name} · {timeAgo(t.createdAt)} · {t.replyCount} {t.replyCount === 1 ? 'reply' : 'replies'}
            </p>
          </li>
        ))}
      </ul>
      {startLink && <div className="mt-4">{startLink}</div>}
    </>
  );
}

function ExamTab({ course: c }: { course: Course }) {
  if (!c.exam) return <Empty>No exam date has been published for {c.code} yet.</Empty>;
  const days = daysUntil(c.exam);
  const rows = [
    { label: 'Exam', value: `${EXAM_KIND[c.exam.kind]} exam` },
    { label: 'Date', value: `${formatExamDate(c.exam.date)}${days >= 0 ? `, ${inDays(days)}` : ' (already held)'}` },
    { label: 'Time', value: formatTime(c.exam.time) },
    { label: 'Room', value: c.exam.room },
    { label: 'Syllabus and format', value: c.exam.notes },
  ].filter((r) => r.value);
  return (
    <dl className="grid gap-4 rounded-[20px] bg-mist p-5 sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.label} className={r.label === 'Syllabus and format' ? 'sm:col-span-2' : ''}>
          <dt className="text-sm text-muted">{r.label}</dt>
          <dd className="font-bold tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// A card in the side column: the latest announcement (pink) or discussion (white). The whole card opens it.
function SideThread({ thread: t, tone }: { thread: ThreadSummary; tone: 'announcement' | 'discussion' }) {
  const announcement = tone === 'announcement';
  return (
    <Link
      to={`/discuss/${t.id}`}
      aria-label={`${announcement ? 'Latest announcement' : 'Latest discussion'}: ${t.title}`}
      className={`block rounded-[28px] border-[1.5px] p-6 transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${ui.focus} ${
        announcement ? 'border-pink-ink bg-pink text-pink-ink' : 'border-ink bg-white text-ink'
      }`}
    >
      <span
        className={`${chipBase} ${announcement ? 'border-pink-ink bg-pink-ink text-pink' : KIND[t.kind].chip}`}
      >
        {announcement && <PinIcon className="h-3.5 w-3.5" />}
        {KIND[t.kind].label}
      </span>
      <p className="mt-3 text-lg leading-snug font-extrabold wrap-anywhere">{t.title}</p>
      <p className={`mt-1 text-[13px] tabular-nums ${announcement ? 'opacity-80' : 'text-muted'}`}>
        {t.author.name} · {announcement ? timeAgo(t.createdAt) : `${t.replyCount} ${t.replyCount === 1 ? 'reply' : 'replies'}`}
      </p>
    </Link>
  );
}
