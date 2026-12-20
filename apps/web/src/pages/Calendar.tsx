import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { listCourses } from '../api/courses';
import { getMe } from '../api/me';
import ExamsDialog from '../components/ExamsDialog';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import { ArrowLeftIcon, ArrowRightIcon, CalendarIcon, PlusIcon } from '../components/icons';
import { yearOfStudy } from '../audience';
import { daysUntil, formatTime, useExams } from '../exams';
import { localDate } from '../localList';
import { ui } from '../ui';

// One thing on the calendar. Only exams for now: the official ones for the student's
// courses, and the exam dates they added themselves on Home.
type CalendarEvent = {
  key: string;
  date: string; // 'YYYY-MM-DD'
  time: string; // 'HH:MM' or ''
  title: string; // "CS301 End-sem exam"
  detail: string; // course name, room
  source: 'course' | 'mine';
  courseCode: string;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EXAM_KIND = { END_SEM: 'End-sem exam', MID_SEM: 'Mid-sem exam' } as const;

const ymd = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

function parse(date: string): { y: number; m: number; d: number } {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m: m - 1, d };
}

function addDays(date: string, days: number): string {
  const { y, m, d } = parse(date);
  return localDate(new Date(y, m, d + days));
}

function longDate(date: string): string {
  const { y, m, d } = parse(date);
  return new Date(y, m, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function whenFromToday(date: string): string {
  const days = daysUntil({ date });
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  if (days === -1) return 'Yesterday';
  return `${-days} days ago`;
}

export default function CalendarPage() {
  const today = localDate();
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses });
  const exams = useExams(me.data?.email);
  const [editingExams, setEditingExams] = useState(false);

  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => {
    const { y, m } = parse(today);
    return { y, m };
  });
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  // Set by the arrow keys: move keyboard focus to the newly selected day once it's drawn.
  const focusSelected = useRef(false);
  useEffect(() => {
    if (!focusSelected.current) return;
    focusSelected.current = false;
    dayRefs.current.get(selected)?.focus();
  }, [selected, month]);

  // Official exams for the student's own courses (same rule as the Courses page:
  // their programme and year; everything when those aren't set), plus their own dates.
  const events = useMemo(() => {
    const programme = me.data?.programme ?? null;
    const year = me.data?.semester ? yearOfStudy(me.data.semester) : null;
    const known = programme !== null && year !== null;
    const list: CalendarEvent[] = [];
    for (const c of courses.data ?? []) {
      if (!c.exam) continue;
      if (known && (c.programme !== programme || c.yearOfStudy !== year)) continue;
      list.push({
        key: `course-${c.code}-${c.exam.date}`,
        date: c.exam.date,
        time: c.exam.time,
        title: `${c.code} ${EXAM_KIND[c.exam.kind]}`,
        detail: [c.name !== c.code ? c.name : null, c.exam.room].filter(Boolean).join(' · '),
        source: 'course',
        courseCode: c.code,
      });
    }
    for (const e of exams.items) {
      // The same course on the same day is already there as the official exam.
      if (list.some((x) => x.source === 'course' && x.courseCode === e.courseCode && x.date === e.date)) continue;
      list.push({
        key: `mine-${e.id}`,
        date: e.date,
        time: e.time,
        title: e.name ? `${e.courseCode} ${e.name}` : `${e.courseCode} exam`,
        detail: e.room,
        source: 'mine',
        courseCode: e.courseCode,
      });
    }
    return list.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99'));
  }, [courses.data, exams.items, me.data]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [events]);

  // The month grid, Monday first, with blank cells before the 1st.
  const first = new Date(month.y, month.m, 1);
  const blanks = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => ymd(month.y, month.m, i + 1));
  const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const inMonth = (date: string) => {
    const p = parse(date);
    return p.y === month.y && p.m === month.m;
  };
  // The day that can be tabbed to: the selected one if it's in this month, else the 1st.
  const focusable = inMonth(selected) ? selected : days[0];

  function showMonth(y: number, m: number) {
    const d = new Date(y, m, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  }

  function select(date: string, focus = false) {
    setSelected(date);
    const p = parse(date);
    if (!inMonth(date)) setMonth({ y: p.y, m: p.m });
    if (focus) focusSelected.current = true;
  }

  // Arrow keys move a day or a week, Home/End go to the start or end of the week.
  function onDayKey(e: KeyboardEvent<HTMLButtonElement>, date: string) {
    const weekday = (new Date(parse(date).y, parse(date).m, parse(date).d).getDay() + 6) % 7;
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekday,
      End: 6 - weekday,
    };
    if (!(e.key in step)) return;
    e.preventDefault();
    select(addDays(date, step[e.key]), true);
  }

  const dayEvents = byDay.get(selected) ?? [];
  const upcoming = events.filter((e) => e.date >= today).slice(0, 5);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title="Calendar" description="Your exams: the official dates for your courses, and the ones you added." />
        <button type="button" onClick={() => setEditingExams(true)} className={ui.outline} disabled={!me.data}>
          <PlusIcon className="h-5 w-5" />
          Add exam date
        </button>
      </div>

      {courses.isError && (
        <div className="mt-6">
          <LoadError onRetry={() => courses.refetch()} message="Couldn't load the course exams." />
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
        <section aria-labelledby="month-title" className={`p-4 sm:p-6 ${ui.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="month-title" className="text-xl font-extrabold" aria-live="polite">
              {monthName}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  select(today);
                  showMonth(parse(today).y, parse(today).m);
                }}
                className={ui.outline}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => showMonth(month.y, month.m - 1)}
                aria-label="Previous month"
                className={`flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink bg-white hover:bg-mist ${ui.focus}`}
              >
                <ArrowLeftIcon />
              </button>
              <button
                type="button"
                onClick={() => showMonth(month.y, month.m + 1)}
                aria-label="Next month"
                className={`flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink bg-white hover:bg-mist ${ui.focus}`}
              >
                <ArrowRightIcon />
              </button>
            </div>
          </div>

          {/* On phones the grid reaches into the card's padding so each day stays at least 44 px wide. */}
          <div className="mt-5 -mx-2 grid grid-cols-7 gap-0.5 text-center text-xs font-bold text-muted sm:mx-0 sm:gap-1" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <ol className="mt-2 -mx-2 grid grid-cols-7 gap-0.5 sm:mx-0 sm:gap-1" aria-label={`Days in ${monthName}`}>
            {Array.from({ length: blanks }, (_, i) => (
              <li key={`blank-${i}`} aria-hidden="true" />
            ))}
            {days.map((date) => {
              const list = byDay.get(date) ?? [];
              const isToday = date === today;
              const isSelected = date === selected;
              const label = `${longDate(date)}${isToday ? ', today' : ''}${
                list.length ? `, ${list.length} ${list.length === 1 ? 'exam' : 'exams'}` : ''
              }`;
              return (
                <li key={date}>
                  <button
                    ref={(el) => {
                      if (el) dayRefs.current.set(date, el);
                      else dayRefs.current.delete(date);
                    }}
                    type="button"
                    aria-label={label}
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                    tabIndex={date === focusable ? 0 : -1}
                    onClick={() => select(date)}
                    onKeyDown={(e) => onDayKey(e, date)}
                    className={`flex h-14 w-full flex-col items-center justify-start gap-1 rounded-2xl border-[1.5px] pt-1.5 text-sm font-bold transition-colors sm:h-20 ${ui.focus} ${
                      isSelected
                        ? 'border-ink bg-ink text-white'
                        : isToday
                          ? 'border-emerald-ink bg-mint text-emerald-ink hover:bg-[#b5ecd1]'
                          : 'border-transparent hover:bg-mist'
                    }`}
                  >
                    <span>{parse(date).d}</span>
                    {list.length > 0 && (
                      <span className="flex flex-wrap justify-center gap-0.5" aria-hidden="true">
                        {list.slice(0, 3).map((e) => (
                          <span
                            key={e.key}
                            className={`h-2 w-2 rounded-full ${
                              e.source === 'course'
                                ? isSelected
                                  ? 'bg-white'
                                  : 'bg-ink'
                                : isSelected
                                  ? 'bg-mint'
                                  : 'bg-emerald'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                    {list[0] && (
                      <span className="hidden max-w-full truncate px-1 text-[11px] font-bold sm:block" aria-hidden="true">
                        {list[0].courseCode}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>

          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-ink" aria-hidden="true" />
              Course exam
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald" aria-hidden="true" />
              Added by you
            </span>
          </p>
        </section>

        <div className="space-y-5">
          <section aria-labelledby="day-title" className={`p-5 sm:p-6 ${ui.card}`} aria-live="polite">
            <h2 id="day-title" className="text-lg font-extrabold">
              {longDate(selected)}
            </h2>
            <p className="text-sm text-muted">{whenFromToday(selected)}</p>
            {dayEvents.length === 0 ? (
              <p className="mt-4 text-muted">Nothing on this day.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {dayEvents.map((e) => (
                  <EventRow key={e.key} event={e} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="upcoming-title" className={`p-5 sm:p-6 ${ui.card}`}>
            <h2 id="upcoming-title" className="text-lg font-extrabold">
              Coming up
            </h2>
            {courses.isPending ? (
              <div className={`mt-4 h-24 ${ui.skeleton}`} aria-busy="true" aria-label="Loading exams" />
            ) : upcoming.length === 0 ? (
              <p className="mt-2 text-muted">
                No exams coming up. Add your exam dates with <span className="font-bold text-ink">Add exam date</span>.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {upcoming.map((e) => (
                  <li key={e.key}>
                    <button
                      type="button"
                      onClick={() => select(e.date)}
                      className={`w-full rounded-2xl text-left hover:bg-mist ${ui.focus}`}
                    >
                      <EventRow event={e} withDate />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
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

function EventRow({ event: e, withDate = false }: { event: CalendarEvent; withDate?: boolean }) {
  const time = formatTime(e.time);
  const when = withDate ? [whenFromToday(e.date), time].filter(Boolean).join(' · ') : time;
  const Row = withDate ? 'span' : 'li';
  return (
    <Row className="flex items-start gap-3 p-1">
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] ${
          e.source === 'course' ? 'border-ink bg-ink text-white' : 'border-emerald-ink bg-mint text-emerald-ink'
        }`}
        aria-hidden="true"
      >
        <CalendarIcon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block font-extrabold wrap-anywhere">{e.title}</span>
        <span className="block text-sm text-muted">
          {[when, e.detail, e.source === 'mine' ? 'Added by you' : null].filter(Boolean).join(' · ')}
        </span>
        {e.source === 'course' && !withDate && (
          <Link to={`/courses/${e.courseCode}`} className={`mt-1 inline-block text-sm ${ui.link}`}>
            Open course
          </Link>
        )}
      </span>
    </Row>
  );
}
