// Achievements for the swipe deck: real calls to the BFF (/api/achievements/*).
import type { Achievement, AchievementPage, NewAchievement, ReactionKind } from '../types';
import { UnauthorizedError } from './errors';

export const PAGE_SIZE = 20;
export const TITLE_MAX = 80;
export const DETAIL_MAX = 160;
export const POSTS_PER_DAY = 5;

// The API answers 404 for a post from another college, and 429 past the daily limit.
export class AchievementError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'AchievementError';
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: init.body ? { 'content-type': 'application/json' } : undefined,
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    if (res.status === 429) {
      throw new AchievementError(429, `You can post ${POSTS_PER_DAY} achievements a day. Try again tomorrow.`);
    }
    if (res.status === 404) throw new AchievementError(404, 'Not found');
    const m = data?.message;
    const message = typeof m === 'string' ? m : Array.isArray(m) ? m.join(', ') : 'Something went wrong. Please try again.';
    throw new AchievementError(res.status, message);
  }
  return data as T;
}

// Today in the student's own time zone, as 'YYYY-MM-DD'.
export function today(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// GET /api/achievements?cursor=<id>
// Newest first, own college only, 20 per page. nextCursor is null on the last page.
export async function listAchievements(cursor: string | null, _limit = PAGE_SIZE): Promise<AchievementPage> {
  const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return call<AchievementPage>(`/api/achievements${qs}`);
}

// POST /api/achievements -> 201 with the new achievement. Author and college come from the session.
export async function createAchievement(input: NewAchievement): Promise<Achievement> {
  const title = input.title.trim();
  const detail = input.detail?.trim() || undefined;
  if (title.length < 3 || title.length > TITLE_MAX) {
    throw new AchievementError(400, `Give it a title of 3 to ${TITLE_MAX} characters.`);
  }
  if (detail && detail.length > DETAIL_MAX) {
    throw new AchievementError(400, `Keep the description under ${DETAIL_MAX} characters.`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.achievedOn) || input.achievedOn > today()) {
    throw new AchievementError(400, "The date can't be in the future.");
  }
  return call<Achievement>('/api/achievements', {
    method: 'POST',
    body: JSON.stringify({ category: input.category, title, detail, achievedOn: input.achievedOn }),
  });
}

// PUT /api/achievements/:id/reactions/:kind. Adding twice is fine.
export async function addReaction(id: string, kind: ReactionKind): Promise<void> {
  await call(`/api/achievements/${encodeURIComponent(id)}/reactions/${kind}`, { method: 'PUT' });
}

// DELETE /api/achievements/:id/reactions/:kind. Removing twice is fine.
export async function removeReaction(id: string, kind: ReactionKind): Promise<void> {
  await call(`/api/achievements/${encodeURIComponent(id)}/reactions/${kind}`, { method: 'DELETE' });
}