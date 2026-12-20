// The Revise list: files a student saved to revise before exams.
// Kept in this browser's localStorage, one list per signed-in email,
// so it works without the backend. (Moving it to the server later means
// replacing the read/write functions below; the screens stay the same.)
import { useCallback, useSyncExternalStore } from 'react';
import { localDate, useLocalList } from './localList';
import type { FileItem } from './types';

export type ReviseItem = {
  id: string;
  title: string;
  subject: string;
  courseCode: string;
  addedAt: string;
  done: boolean;
};

const EMPTY: ReviseItem[] = [];
const listeners = new Set<() => void>();
// Last value read for each key, so React gets the same array until it really changes.
const cache = new Map<string, { raw: string | null; items: ReviseItem[] }>();

function keyFor(email: string): string {
  return `campusshare.revise.${email.toLowerCase()}`;
}

function read(key: string): ReviseItem[] {
  const raw = localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.items;
  let items: ReviseItem[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) items = parsed as ReviseItem[];
  } catch {
    // Broken data: start again with an empty list.
  }
  cache.set(key, { raw, items });
  return items;
}

function write(key: string, items: ReviseItem[]) {
  localStorage.setItem(key, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Other tabs changing the list.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useRevise(email: string | undefined) {
  const key = email ? keyFor(email) : null;
  const items = useSyncExternalStore(subscribe, () => (key ? read(key) : EMPTY));

  const update = useCallback(
    (change: (list: ReviseItem[]) => ReviseItem[]) => {
      if (key) write(key, change(read(key)));
    },
    [key],
  );

  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const add = useCallback(
    (file: Pick<FileItem, 'id' | 'title' | 'subject' | 'courseCode'>) =>
      update((list) =>
        list.some((i) => i.id === file.id)
          ? list
          : [
              ...list,
              {
                id: file.id,
                title: file.title,
                subject: file.subject,
                courseCode: file.courseCode,
                addedAt: new Date().toISOString(),
                done: false,
              },
            ],
      ),
    [update],
  );

  const remove = useCallback((id: string) => update((list) => list.filter((i) => i.id !== id)), [update]);

  // The days the student ticked something as revised, for the streak. Kept apart from the
  // list, so clearing revised files doesn't lose the streak.
  const [days, updateDays] = useLocalList<string>(email ? `campusshare.reviseDays.${email.toLowerCase()}` : null);

  const toggleDone = useCallback(
    (id: string) => {
      const ticking = key ? read(key).some((i) => i.id === id && !i.done) : false;
      update((list) => list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
      if (ticking) {
        const today = localDate();
        updateDays((list) => (list.includes(today) ? list : [...list, today].slice(-60)));
      }
    },
    [key, update, updateDays],
  );

  const clearDone = useCallback(() => update((list) => list.filter((i) => !i.done)), [update]);

  return { items, has, add, remove, toggleDone, clearDone, streak: streakFrom(days) };
}

// Days in a row with at least one file ticked, ending today (or yesterday, so the streak
// doesn't drop to 0 in the morning before today's revision). 0 when neither.
export function streakFrom(days: string[], today = localDate()): number {
  const set = new Set(days);
  let end = today;
  if (!set.has(end)) {
    const [y, m, d] = today.split('-').map(Number);
    end = localDate(new Date(y, m - 1, d - 1));
    if (!set.has(end)) return 0;
  }
  let count = 0;
  let cursor = end;
  while (set.has(cursor)) {
    count++;
    const [y, m, d] = cursor.split('-').map(Number);
    cursor = localDate(new Date(y, m - 1, d - 1));
  }
  return count;
}
