import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { listCrunch } from '../api/files';
import { listCourses } from '../api/courses';
import { getMe } from '../api/me';
import ExamsDialog from '../components/ExamsDialog';
import { ArrowRightIcon, CalendarIcon, FireIcon, MessageIcon, PinIcon, PlusIcon } from '../components/icons';
import { ordinal, programmeLabel, yearOfStudy } from '../audience';
import { daysUntil, formatExamDate, formatTime, useExams } from '../exams';
import { timeAgo } from '../format';
import { useRevise } from '../revise';
import { ui } from '../ui';
import { useThreads } from '../features/discussions/api';
import { roleBadge } from '../features/discussions/labels';
import { NEW_POST_PATH } from '../features/discussions/prefill';
import type { NewPostPrefill } from '../features/discussions/prefill';
import { isTeacher } from '../roles';
import type { Profile } from '../types';

// "Dr. Kavita Rao" -> "Kavita", "Priya Sharma" -> "Priya"
function firstName(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter((w) => !/^(dr|prof|mr|mrs|ms)\.?$/i.test(w));
  return words[0] ?? displayName;
}

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// "NIT MEGHALAYA · B.TECH 2ND YEAR": the college, then the programme and year (or department).
function eyebrow(me: Profile): string {
  const study =
    me.programme && me.semester
      ? `${programmeLabel(me.programme)} ${ordinal(yearOfStudy(me.semester))} year`
      : me.programme
        ? programmeLabel(me.programme)
        : me.department;
  return [me.college.shortName, study].filter(Boolean).join(' · ');
}

// "Sun, 20 Dec"
function todayChip(now = new Date()): string {
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'short' });
  const day = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${weekday}, ${day}`;
}

export default function Home() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const exams = useExams(me.data?.email);
  const [editingExams, setEditingExams] = useState(false);

  if (!me.data) return null; // The layout shows the loading state until the profile is here.
  const next = exams.upcoming[0];
  const examsSoon = next !== undefined && daysUntil(next) <= 14;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-bold tracking-wider text-muted uppercase">{eyebrow(me.data)}</p>
          <h1 className="mt-1 text-[32px] leading-tight font-extrabold tracking-tight sm:text-[38px]">
            {greeting()}, {firstName(me.data.displayName)}
          </h1>
          <p className={ui.lead}>{examsSoon ? "Exams are coming up. Here's your plan for today." : "Here's your plan for today."}</p>
        </div>
        <p className="rounded-full border-[1.5px] border-ink px-3.5 py-1 text-sm font-bold">{todayChip()}</p>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {isTeacher(me.data.role) && <TeachingCard />}
        <NextExamCard exams={exams.upcoming} onEdit={() => setEditingExams(true)} />
        <RevisionCard email={me.data.email} />
        <CrunchCard />
        <div className="grid content-start gap-5">
          <AnnouncementCard />
        </div>
      </div>

      <ExamsDialog
        open={editingExams}
        onClose={() => setEditingExams(false)}
        exams={exams.upcoming}
        onAdd={exams.add}
        onRemove={exams.remove}
      />
    </div>
  );
}

const cardEyebrow = 'text-[13px] font-extrabold tracking-wider uppercase';

function NextExamCard({ exams, onEdit }: { exams: ReturnType<typeof useExams>['upcoming']; onEdit: () => void }) {
  const next = exams[0];
  const later = exams.slice(1, 4);
  const days = next ? daysUntil(next) : 0;

  return (
    <section aria-labelledby="next-exam" className="rounded-[28px] border-[1.5px] border-ink bg-emerald p-6 text-emerald-ink sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 id="next-exam" className={cardEyebrow}>
          Next exam
        </h2>
        {next && (
          <button
            type="button"
            onClick={onEdit}
            className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] border-emerald-ink px-4 text-sm font-bold hover:bg-white/25 ${ui.focus}`}
          >
            Edit exams
          </button>
        )}
      </div>

      {next ? (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="text-[56px] leading-none font-extrabold tracking-tight tabular-nums sm:text-[64px]">
              {days === 0 ? 'Today' : days === 1 ? '1 day' : `${days} days`}
            </p>
            <div className="min-w-0 leading-snug">
              <p className="text-lg font-extrabold wrap-anywhere">
                {next.courseCode}
                {next.name && ` · ${next.name}`}
              </p>
              <p className="font-medium">
                {[formatExamDate(next.date), formatTime(next.time), next.room].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          {later.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-extrabold">Up next</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {later.map((e) => (
                  <li key={e.id} className="rounded-full bg-emerald-ink px-3 py-1 text-[13px] font-bold text-white tabular-nums">
                    {e.courseCode} · {formatExamDate(e.date, false)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="mt-3 text-2xl font-extrabold tracking-tight">No exams added yet</p>
          <p className="mt-1 font-medium">Add your exam dates to see a countdown here.</p>
          <button type="button" onClick={onEdit} className={`mt-5 ${ui.primary}`}>
            <PlusIcon className="h-5 w-5" />
            Add your exams
          </button>
        </>
      )}
    </section>
  );
}

function RevisionCard({ email }: { email: string }) {
  const { items, streak } = useRevise(email);
  const done = items.filter((i) => i.done).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  const buttonOnDark = `${ui.button} bg-emerald text-emerald-ink hover:bg-[#00965f] focus-visible:outline-white`;

  return (
    <section aria-labelledby="your-revision" className="rounded-[28px] border-[1.5px] border-ink bg-ink p-6 text-white sm:p-7">
      <h2 id="your-revision" className={`${cardEyebrow} text-white/70`}>
        Your revision
      </h2>
      {items.length > 0 ? (
        <>
          <p className="mt-3 text-[28px] leading-tight font-extrabold tracking-tight tabular-nums sm:text-[32px]">
            {done === items.length
              ? items.length === 1
                ? '1 file revised'
                : `All ${items.length} files revised`
              : `${done} of ${items.length} ${items.length === 1 ? 'file' : 'files'} revised`}
          </p>
          <div
            role="progressbar"
            aria-label="Files revised"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20"
          >
            <div className="h-full rounded-full bg-emerald motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/revise" className={buttonOnDark}>
              Continue revising
            </Link>
            {streak > 0 && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-bold tabular-nums">
                <FireIcon className="h-4 w-4 text-pink" />
                {streak}-day streak
              </span>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-2xl font-extrabold tracking-tight">Nothing to revise yet</p>
          <p className="mt-1 text-white/75">Save files from the Library and tick them off as you revise.</p>
          <Link to="/library" className={`mt-5 ${buttonOnDark}`}>
            Browse the Library
          </Link>
        </>
      )}
    </section>
  );
}

// Same query as the Exam Crunch page with no course filter, so the two share data.
const RANKS = ['bg-emerald text-emerald-ink', 'bg-mint text-emerald-ink', 'bg-pink text-pink-ink'];

function CrunchCard() {
  const crunch = useQuery({ queryKey: ['files', 'crunch', { code: '' }], queryFn: () => listCrunch() });
  const top = (crunch.data ?? []).slice(0, 3);

  return (
    <section aria-labelledby="crunch-title" className={`p-6 sm:p-7 ${ui.card}`}>
      <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-mist pb-3">
        <h2 id="crunch-title" className="flex items-center gap-2 text-lg font-extrabold">
          <FireIcon className="h-5 w-5 text-pink-ink" />
          Exam Crunch this week
        </h2>
        <Link to="/crunch" className={`text-sm ${ui.link}`}>
          See all
        </Link>
      </div>
      {crunch.isPending ? (
        <div className="mt-4 space-y-3" aria-busy="true" aria-label="Loading Exam Crunch">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-12 ${ui.skeleton}`} />
          ))}
        </div>
      ) : crunch.isError ? (
        <p className="mt-4 text-sm">
          Couldn't load it.{' '}
          <button type="button" onClick={() => crunch.refetch()} className={ui.link}>
            Try again
          </button>
        </p>
      ) : top.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No downloads yet this week.</p>
      ) : (
        <ol className="divide-y-[1.5px] divide-mist">
          {top.map((f, i) => (
            <li key={f.id} className="flex items-center gap-3.5 py-3.5">
              <span
                aria-hidden="true"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink text-sm font-extrabold ${RANKS[i]}`}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <Link to={`/files/${f.id}`} className={`rounded font-bold wrap-anywhere hover:underline ${ui.focus}`}>
                  {f.title}
                </Link>
                <p className="text-[13px] text-muted">
                  {f.courseCode} · {f.subject}
                </p>
              </div>
              <p className="shrink-0 text-[13px] text-muted tabular-nums">
                {f.downloads} {f.downloads === 1 ? 'download' : 'downloads'}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AnnouncementCard() {
  const list = useThreads({ show: 'announcements' });
  // The newest announcement, by when it was posted (the list is ordered by latest reply).
  const latest = [...(list.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const badge = latest ? roleBadge(latest.author.role) : null;

  if (list.isPending) return <div className={`h-36 ${ui.skeleton}`} aria-busy="true" aria-label="Loading announcements" />;

  return (
    <section aria-label="Latest announcement" className="rounded-[28px] border-[1.5px] border-pink-ink bg-pink p-6 text-pink-ink">
      {latest ? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-ink px-2.5 py-1 text-xs font-bold text-pink">
              <PinIcon className="h-3.5 w-3.5" />
              Announcement
            </span>
            <time dateTime={latest.createdAt} className="text-[13px]">
              {timeAgo(latest.createdAt)}
            </time>
          </div>
          <h2 className="mt-3 text-lg leading-snug font-extrabold wrap-anywhere">
            <Link to={`/discuss/${latest.id}`} className={`rounded hover:underline ${ui.focus}`}>
              {latest.title}
            </Link>
          </h2>
          <p className="mt-1 text-[13px]">
            {latest.author.name}
            {badge && ` · ${badge}`}
          </p>
        </>
      ) : (
        <p className="font-bold">
          No announcements yet.{' '}
          <Link to="/discuss" className={`font-bold underline underline-offset-4 ${ui.focus}`}>
            Go to Discussions
          </Link>
        </p>
      )}
    </section>
  );
}

// Teachers only: the courses they teach, each with its exam and quick actions.
function TeachingCard() {
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses });
  const mine = (courses.data ?? []).filter((c) => c.taughtByMe);

  if (courses.isPending) {
    return <div className={`h-40 lg:col-span-2 ${ui.skeleton}`} aria-busy="true" aria-label="Loading your courses" />;
  }

  return (
    <section aria-labelledby="teaching-title" className={`p-6 lg:col-span-2 ${ui.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="teaching-title" className="text-[13px] font-bold tracking-wider text-muted uppercase">
          Courses you teach
        </h2>
        <Link to="/courses" className={`text-sm ${ui.link}`}>
          All courses
        </Link>
      </div>
      {courses.isError ? (
        <p className="mt-3 text-muted">Couldn't load your courses.</p>
      ) : mine.length === 0 ? (
        <p className="mt-3 text-muted">No courses list you as their teacher yet.</p>
      ) : (
        <ul className="mt-3 divide-y-[1.5px] divide-mist">
          {mine.map((c) => {
            const days = c.exam ? daysUntil(c.exam) : -1;
            const announce: NewPostPrefill = { courseCode: c.code, kind: 'ANNOUNCEMENT' };
            return (
              <li key={c.code} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-extrabold wrap-anywhere">
                    {c.code} · {c.name}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {c.exam && days >= 0
                        ? `${c.exam.kind === 'END_SEM' ? 'End-sem' : 'Mid-sem'} ${formatExamDate(c.exam.date)}`
                        : 'No exam set'}
                    </span>
                    <span>
                      {c.fileCount} {c.fileCount === 1 ? 'file' : 'files'} · {c.discussionCount}{' '}
                      {c.discussionCount === 1 ? 'discussion' : 'discussions'}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={NEW_POST_PATH}
                    state={announce}
                    className={`${ui.buttonSmall} border-[1.5px] border-ink bg-white text-ink hover:bg-mist`}
                  >
                    <MessageIcon className="h-4 w-4" />
                    Post announcement
                  </Link>
                  <Link to={`/courses/${c.code}`} className={`${ui.buttonSmall} bg-ink text-white hover:bg-ink/85`}>
                    Open course
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
