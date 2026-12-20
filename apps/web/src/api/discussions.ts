// Discussion board: real calls to the BFF (/api/threads, /api/replies).
// The college and the person always come from the session, never from the request.
import type { NewThread, Role, Thread, ThreadSummary } from '../types';
import { UnauthorizedError } from './errors';

export const TITLE_MAX = 120;
export const BODY_MAX = 2000;
export const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

// 400 bad input, 403 not allowed, 404 missing (or at another college).
export class DiscussionError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'DiscussionError';
    this.status = status;
  }
}

// Teachers and admins can delete any post (moderation).
export function isModerator(role: Role | null): boolean {
  return role === 'FACULTY' || role === 'ADMIN';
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
    if (res.status === 429) throw new DiscussionError(429, "You're posting too fast. Wait a bit and try again.");
    if (res.status === 404) throw new DiscussionError(404, 'This discussion was deleted or is not at your college.');
    const m = data?.message;
    const message =
      typeof m === 'string' ? m : Array.isArray(m) ? m.join(', ') : 'Something went wrong. Please try again.';
    throw new DiscussionError(res.status, message);
  }
  return data as T;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export type ThreadFilters = {
  q?: string;
  courseCode?: string; // exact course, e.g. CS301 (the course page)
  show?: 'all' | 'discussions' | 'announcements';
};

type Page = { items: ThreadSummary[]; nextCursor: string | null };
const MAX_PAGES = 5; // up to 100 threads

// GET /api/threads?kind=&courseCode=&cursor=
// Announcements pinned first, then latest activity. q is filtered here (no text search on the server).
export async function listThreads(filters: ThreadFilters = {}): Promise<ThreadSummary[]> {
  const kind =
    filters.show === 'discussions' ? 'DISCUSSION' : filters.show === 'announcements' ? 'ANNOUNCEMENT' : undefined;
  const items: ThreadSummary[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < MAX_PAGES; i++) {
    const p = new URLSearchParams();
    if (kind) p.set('kind', kind);
    if (filters.courseCode) p.set('courseCode', filters.courseCode);
    if (cursor) p.set('cursor', cursor);
    const qs = p.toString();
    const page: Page = await call<Page>(`/api/threads${qs ? `?${qs}` : ''}`);
    items.push(...page.items);
    cursor = page.nextCursor;
    if (!cursor) break;
  }
  const q = (filters.q ?? '').trim().toLowerCase();
  return q
    ? items.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.excerpt.toLowerCase().includes(q) ||
          (t.courseCode ?? '').toLowerCase().includes(q),
      )
    : items;
}

// GET /api/threads/:id (null when deleted or at another college)
export async function getThread(id: string): Promise<Thread | null> {
  try {
    return await call<Thread>(`/api/threads/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof DiscussionError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

// POST /api/threads -> 201. Discussions need a course; announcements are faculty-only
// and may name a course or be college-wide.
export async function createThread(input: NewThread): Promise<{ id: string }> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 3 || title.length > TITLE_MAX) {
    throw new DiscussionError(400, `Give it a title of 3 to ${TITLE_MAX} characters.`);
  }
  if (body.length < 1) throw new DiscussionError(400, 'Write something first.');
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  const courseCode = (input.courseCode ?? '').trim().toUpperCase() || undefined;
  if (input.kind === 'DISCUSSION' && !courseCode) throw new DiscussionError(400, 'Use a course code like CS301.');
  if (courseCode && !COURSE_CODE.test(courseCode)) throw new DiscussionError(400, 'Use a course code like CS301.');
  const t = await call<{ id: string }>('/api/threads', json('POST', { kind: input.kind, courseCode, title, body }));
  return { id: t.id };
}

// DELETE /api/threads/:id -> 204. The author or a teacher. Replies go with it.
export async function deleteThread(id: string): Promise<void> {
  await call(`/api/threads/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// POST /api/threads/:id/replies -> 201
export async function createReply(threadId: string, text: string): Promise<void> {
  const body = text.trim();
  if (body.length < 1) throw new DiscussionError(400, 'Write a reply first.');
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  await call(`/api/threads/${encodeURIComponent(threadId)}/replies`, json('POST', { body }));
}

// PATCH /api/replies/:replyId { body }. The author only.
export async function updateReply(_threadId: string, replyId: string, text: string): Promise<void> {
  const body = text.trim();
  if (body.length < 1) throw new DiscussionError(400, 'A reply needs some text. To remove it, delete it.');
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  await call(`/api/replies/${encodeURIComponent(replyId)}`, json('PATCH', { body }));
}

// DELETE /api/replies/:replyId -> 204. The author or a teacher.
export async function deleteReply(_threadId: string, replyId: string): Promise<void> {
  await call(`/api/replies/${encodeURIComponent(replyId)}`, { method: 'DELETE' });
}