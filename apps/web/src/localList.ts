// A list saved in this browser's localStorage, shared by every screen that reads the
// same key and kept in step across tabs. Used for things a student keeps on their own
// device until the backend stores them: exam dates and revision days.
import { useCallback, useSyncExternalStore } from 'react';

const EMPTY: never[] = [];
const listeners = new Set<() => void>();
// The last value read for each key, so React gets the same array until it really changes.
const cache = new Map<string, { raw: string | null; items: unknown[] }>();

function read<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.items as T[];
  let items: unknown[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    // Broken data: start again with an empty list.
  }
  cache.set(key, { raw, items });
  return items as T[];
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

// key null (nobody signed in yet): an empty list that ignores changes.
export function useLocalList<T>(key: string | null): [T[], (change: (list: T[]) => T[]) => void] {
  const items = useSyncExternalStore(subscribe, () => (key ? read<T>(key) : (EMPTY as T[])));
  const update = useCallback(
    (change: (list: T[]) => T[]) => {
      if (!key) return;
      localStorage.setItem(key, JSON.stringify(change(read<T>(key))));
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [items, update];
}

// Today in the student's own time zone, as 'YYYY-MM-DD'.
export function localDate(d = new Date()): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

// Whole calendar days from `from` to `to` (both 'YYYY-MM-DD'): 0 for the same day.
export function daysBetween(from: string, to: string): number {
  const [a, b] = [from, to].map((s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86_400_000);
}
