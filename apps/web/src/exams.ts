// A student's own exam dates, for the countdown on Home. Saved in this browser, one
// list per signed-in email, until the college timetable comes from the backend.
import { useCallback, useMemo } from 'react';
import { daysBetween, localDate, useLocalList } from './localList';

export type Exam = {
  id: string;
  courseCode: string; // e.g. CS301
  name: string; // e.g. "DBMS end-sem"; may be empty
  date: string; // 'YYYY-MM-DD'
  time: string; // 'HH:MM' (24 h); may be empty
  room: string; // may be empty
};

export const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

export function useExams(email: string | undefined) {
  const [items, update] = useLocalList<Exam>(email ? `campusshare.exams.${email.toLowerCase()}` : null);
  const today = localDate();

  // Today's and later exams, soonest first. Past ones are kept but not shown.
  const upcoming = useMemo(
    () =>
      items
        .filter((e) => e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99')),
    [items, today],
  );

  const add = useCallback(
    (exam: Omit<Exam, 'id'>) => update((list) => [...list, { ...exam, id: `e${Date.now()}` }]),
    [update],
  );
  const remove = useCallback((id: string) => update((list) => list.filter((e) => e.id !== id)), [update]);

  // items: every saved exam, past ones too (the Calendar shows them).
  return { items, upcoming, add, remove };
}

// 0 today, 1 tomorrow, ...
export function daysUntil(exam: Pick<Exam, 'date'>): number {
  return daysBetween(localDate(), exam.date);
}

// "9:30 AM" from "09:30"; "" when no time was given.
export function formatTime(hhmm: string): string {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-IN', { hour: 'numeric', minute: m ? '2-digit' : undefined, hour12: true }).toUpperCase();
}

// "Fri 25 Dec" from "2026-12-25".
export function formatExamDate(ymd: string, withWeekday = true): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: withWeekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
  });
}
