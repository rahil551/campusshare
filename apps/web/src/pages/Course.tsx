import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CourseError, EXAM_NOTES_MAX, EXAM_ROOM_MAX, getCourse, setCourseExam } from '../api/courses';
import { listCourseFiles } from '../api/files';
import { useThreads } from '../features/discussions/api';
import { chipBase, KIND } from '../features/discussions/labels';
import { NEW_POST_PATH } from '../features/discussions/prefill';
import type { NewPostPrefill } from '../features/discussions/prefill';
import LoadError from '../components/LoadError';
import ReviseButton from '../components/ReviseButton';
import OfficialBadge from '../components/OfficialBadge';
import { ArrowLeftIcon, CalendarIcon, FileIcon, FireIcon, MessageIcon, PinIcon, PlusIcon, UploadIcon, UserIcon, UsersIcon } from '../components/icons';
import NotFound from './NotFound';
import { daysUntil, formatExamDate, formatTime } from '../exams';
import { formatSize, timeAgo } from '../format';
import { ordinal, programmeLabel } from '../audience';
import { fileKind, subjectTone } from '../styles';
import { ui } from '../ui';
import { useToast } from '../toast';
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
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((item) => item.value === params.get('tab'))?.value ?? 'files';
  function setTab(next: Tab) {
    setParams({ tab: next }, { replace: true, preventScrollReset: true });
  }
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
      <Link to="/courses" className={`inline-flex min-h-11 items-center gap-2 text-sm ${ui.link}`}>
        <ArrowLeftIcon className="h-4 w-4" />
        Courses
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
                newPost="discussion"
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
                newPost={c.canManage ? 'announcement' : undefined}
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
              <p className="mt-2 text-xl leading-snug font-extrabold">{examWhen(c.exam)}</p>
              {c.exam.notes && <p className="mt-2 text-white/85">{c.exam.notes}</p>}
            </section>
          )}
          {!examUpcoming && c.canManage && (
            <section aria-labelledby="set-exam-title" className="rounded-[28px] border-[1.5px] border-dashed border-ink bg-mist/60 p-6">
              <h2 id="set-exam-title" className="font-extrabold">
                No upcoming exam set
              </h2>
              <p className="mt-1 text-sm text-muted">Set the date, time and room so your students see it.</p>
              <button
                type="button"
                onClick={() => {
                  setTab('exam');
                  tabRefs.current.exam?.focus();
                }}
                className={`mt-4 ${ui.outline}`}
              >
                <CalendarIcon className="h-5 w-5" />
                Set exam
              </button>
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
        <span className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>{c.subject}</span>
          {c.taughtByMe && (
            <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-xs font-bold text-ink">
              <UserIcon className="h-3.5 w-3.5" />
              You teach this course
            </span>
          )}
        </span>
        {c.exam && days >= 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-[13px] font-bold text-ink">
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
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-bold">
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
              {f.official && (
                <span className="ml-2 align-middle">
                  <OfficialBadge />
                </span>
              )}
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
  newPost,
}: {
  code: string;
  items: ThreadSummary[];
  pending: boolean;
  failed: boolean;
  onRetry: () => void;
  empty: string;
  newPost?: 'discussion' | 'announcement';
}) {
  const prefill: NewPostPrefill =
    newPost === 'announcement' ? { courseCode: code, kind: 'ANNOUNCEMENT' } : { courseCode: code };
  const startLink = newPost ? (
    <Link to={NEW_POST_PATH} state={prefill} className={ui.outline}>
      <PlusIcon className="h-5 w-5" />
      {newPost === 'announcement' ? `New announcement for ${code}` : `New post for ${code}`}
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
            <p className="mt-0.5 text-[13px] text-muted">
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
  const [editing, setEditing] = useState(false);

  if (editing) return <ExamEditor course={c} onDone={() => setEditing(false)} />;

  const manage = c.canManage && (
    <button type="button" onClick={() => setEditing(true)} className={ui.outline}>
      <CalendarIcon className="h-5 w-5" />
      {c.exam ? 'Edit exam' : 'Set exam'}
    </button>
  );

  if (!c.exam) {
    return (
      <Empty action={manage || undefined}>
        {c.canManage
          ? `No exam is set for ${c.code}. Students see it here, on their Calendar and on the course page once you set it.`
          : `No exam date has been published for ${c.code} yet.`}
      </Empty>
    );
  }
  const days = daysUntil(c.exam);
  const rows = [
    { label: 'Exam', value: `${EXAM_KIND[c.exam.kind]} exam` },
    { label: 'Date', value: `${formatExamDate(c.exam.date)}${days >= 0 ? `, ${inDays(days)}` : ' (already held)'}` },
    { label: 'Time', value: formatTime(c.exam.time) },
    { label: 'Room', value: c.exam.room },
    { label: 'Syllabus and format', value: c.exam.notes },
  ].filter((r) => r.value);
  return (
    <>
      <dl className="grid gap-4 rounded-[20px] bg-mist p-5 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className={r.label === 'Syllabus and format' ? 'sm:col-span-2' : ''}>
            <dt className="text-sm text-muted">{r.label}</dt>
            <dd className="font-bold">{r.value}</dd>
          </div>
        ))}
      </dl>
      {manage && <div className="mt-4">{manage}</div>}
    </>
  );
}

type ExamErrors = Partial<Record<'date' | 'time', string>>;

// The teacher's form for the course's official exam. The server checks they teach it.
function ExamEditor({ course: c, onDone }: { course: Course; onDone: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [kind, setKind] = useState<CourseExam['kind']>(c.exam?.kind ?? 'END_SEM');
  const [date, setDate] = useState(c.exam?.date ?? '');
  const [time, setTime] = useState(c.exam?.time ?? '');
  const [room, setRoom] = useState(c.exam?.room ?? '');
  const [notes, setNotes] = useState(c.exam?.notes ?? '');
  const [errors, setErrors] = useState<ExamErrors>({});
  const [confirmRemove, setConfirmRemove] = useState(false);

  const save = useMutation({
    mutationFn: (exam: CourseExam | null) => setCourseExam(c.code, exam),
    onSuccess: (_course, exam) => {
      toast(exam ? `Saved the ${c.code} exam.` : `Removed the ${c.code} exam.`);
      onDone();
      return queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: ExamErrors = {};
    if (!date) next.date = 'Pick the date.';
    setErrors(next);
    if (next.date) {
      document.getElementById('exam-edit-date')?.focus();
      return;
    }
    save.mutate({ kind, date, time, room: room.trim(), notes: notes.trim() });
  }

  const serverError =
    save.error instanceof CourseError ? save.error.message : save.error ? "Couldn't save. Check your connection and try again." : '';

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <fieldset disabled={save.isPending} className="space-y-5">
        <fieldset>
          <legend className={ui.label}>Exam</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(['END_SEM', 'MID_SEM'] as const).map((k) => (
              <label
                key={k}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink px-4 font-bold has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink ${
                  kind === k ? 'bg-ink text-white' : 'bg-white hover:bg-mist'
                }`}
              >
                <input type="radio" name="exam-kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                {EXAM_KIND[k]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="exam-edit-date" className={ui.label}>
              Date
            </label>
            <input
              id="exam-edit-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((x) => ({ ...x, date: undefined }));
              }}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={errors.date ? 'exam-edit-date-error' : undefined}
              className={ui.input}
            />
            {errors.date && (
              <p id="exam-edit-date-error" className={ui.error}>
                {errors.date}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="exam-edit-time" className={ui.label}>
              Time <span className="font-medium text-muted">(optional)</span>
            </label>
            <input id="exam-edit-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={ui.input} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exam-edit-room" className={ui.label}>
            Room <span className="font-medium text-muted">(optional)</span>
          </label>
          <input
            id="exam-edit-room"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            maxLength={EXAM_ROOM_MAX}
            placeholder="LH-2"
            className={`${ui.input} sm:max-w-60`}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="exam-edit-notes" className={ui.label}>
              Syllabus and format <span className="font-medium text-muted">(optional)</span>
            </label>
            <span className="text-xs text-muted tabular-nums" aria-hidden="true">
              {notes.length}/{EXAM_NOTES_MAX}
            </span>
          </div>
          <textarea
            id="exam-edit-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={EXAM_NOTES_MAX}
            rows={3}
            placeholder="Units 1 to 5. 3 hours, 100 marks."
            className={`${ui.inputBase} rounded-2xl px-4 py-2.5 text-base`}
          />
        </div>

        {serverError && (
          <p role="alert" className={ui.error}>
            {serverError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={ui.primary}>
            {save.isPending ? 'Saving…' : 'Save exam'}
          </button>
          <button type="button" onClick={onDone} className={ui.outline}>
            Cancel
          </button>
          {c.exam && !confirmRemove && (
            <button type="button" onClick={() => setConfirmRemove(true)} className={`ml-auto ${ui.danger}`}>
              Remove exam
            </button>
          )}
        </div>

        {confirmRemove && (
          <div role="alertdialog" aria-labelledby="remove-exam-title" className="rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-4 text-pink-ink">
            <p id="remove-exam-title" className="font-extrabold">
              Remove the {c.code} exam?
            </p>
            <p className="mt-1 text-sm">Students won't see an exam date for this course until you set one again.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={() => save.mutate(null)} className={`${ui.button} bg-pink-ink text-white hover:bg-[#470c1e]`}>
                Yes, remove it
              </button>
              <button type="button" onClick={() => setConfirmRemove(false)} className={ui.outline}>
                Keep it
              </button>
            </div>
          </div>
        )}
      </fieldset>
    </form>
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
      <p className={`mt-1 text-[13px] ${announcement ? 'opacity-80' : 'text-muted'}`}>
        {t.author.name} · {announcement ? timeAgo(t.createdAt) : `${t.replyCount} ${t.replyCount === 1 ? 'reply' : 'replies'}`}
      </p>
    </Link>
  );
}
