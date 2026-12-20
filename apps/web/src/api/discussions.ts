// Discussion board data. Returns mock data for now; when a backend exists, only this
// file changes (see the comments for each route). Like every service, the college and
// the person always come from the session, never from the request.
import type { NewThread, PostAuthor, Profile, Reply, Role, Thread, ThreadSummary } from '../types';
import { getMe } from './me';
import { MOCK_COLLEGES } from './mock';
import { mockGoing, mockReplies, mockThreads } from './mockDiscussions';
import type { MockReply, MockThread } from './mockDiscussions';
import { LIVE } from './mode';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const TITLE_MAX = 120;
export const BODY_MAX = 2000;
export const PLACE_MAX = 80;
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
// Staff get a badge but no extra rights.
export function isModerator(role: Role | null): boolean {
  return role === 'FACULTY' || role === 'ADMIN';
}

// Live mode: sign-in is real, but discussions have no backend yet, so it shows the
// demo college's sample posts (same as the file screens).
function collegeOf(viewer: Profile): string {
  return LIVE ? MOCK_COLLEGES[0].id : viewer.college.id;
}

function collegeThreads(viewer: Profile): MockThread[] {
  const college = collegeOf(viewer);
  return mockThreads.filter((t) => t.collegeId === college);
}

function findThread(viewer: Profile, id: string): MockThread {
  const t = collegeThreads(viewer).find((x) => x.id === id);
  if (!t) throw new DiscussionError(404, 'This discussion was deleted or is not at your college.');
  return t;
}

function authorFor(post: MockThread | MockReply, viewer: Profile): PostAuthor {
  return { name: post.authorName, role: post.authorRole, isYou: post.authorId === viewer.id };
}

function repliesOf(threadId: string): MockReply[] {
  return mockReplies.filter((r) => r.threadId === threadId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function summarize(t: MockThread, viewer: Profile): ThreadSummary {
  const replies = repliesOf(t.id);
  const excerpt = t.body.replace(/\s+/g, ' ').trim();
  return {
    id: t.id,
    kind: t.kind,
    courseCode: t.courseCode,
    title: t.title,
    excerpt: excerpt.length > 160 ? `${excerpt.slice(0, 157).trimEnd()}…` : excerpt,
    author: authorFor(t, viewer),
    createdAt: t.createdAt,
    lastActivityAt: replies.length ? replies[replies.length - 1].createdAt : t.createdAt,
    replyCount: replies.length,
    session:
      t.kind === 'SESSION' && t.startsAt && t.place
        ? (() => {
            const mine = mockGoing.has(`${t.id}|${viewer.id}`);
            return { startsAt: t.startsAt, place: t.place, going: t.goingOthers + (mine ? 1 : 0), goingMine: mine };
          })()
        : null,
  };
}

export type ThreadFilters = {
  q?: string;
  courseCode?: string; // exact course, e.g. CS301 (the course page)
  show?: 'all' | 'discussions' | 'sessions' | 'announcements';
};

// Later: GET /api/discussions?q=&show=
// Latest activity first. In the "all" view, announcements are pinned above everything else.
export async function listThreads(filters: ThreadFilters = {}): Promise<ThreadSummary[]> {
  const viewer = await getMe();
  await delay(300);
  const q = (filters.q ?? '').trim().toLowerCase();
  const show = filters.show ?? 'all';
  const items = collegeThreads(viewer)
    .filter(
      (t) =>
        (!q ||
          t.title.toLowerCase().includes(q) ||
          t.body.toLowerCase().includes(q) ||
          (t.courseCode ?? '').toLowerCase().includes(q)) &&
        (!filters.courseCode || t.courseCode === filters.courseCode) &&
        (show !== 'discussions' || t.kind === 'DISCUSSION') &&
        (show !== 'sessions' || t.kind === 'SESSION') &&
        (show !== 'announcements' || t.kind === 'ANNOUNCEMENT'),
    )
    .map((t) => summarize(t, viewer));
  const pinned = (t: ThreadSummary) => (show === 'all' && t.kind === 'ANNOUNCEMENT' ? 0 : 1);
  return items.sort((a, b) => pinned(a) - pinned(b) || b.lastActivityAt.localeCompare(a.lastActivityAt));
}

// Later: GET /api/discussions/:id (404 when deleted or at another college)
export async function getThread(id: string): Promise<Thread | null> {
  const viewer = await getMe();
  await delay(250);
  const t = collegeThreads(viewer).find((x) => x.id === id);
  if (!t) return null;
  const mod = isModerator(viewer.role);
  return {
    ...summarize(t, viewer),
    body: t.body,
    replies: repliesOf(t.id).map(
      (r): Reply => ({
        id: r.id,
        body: r.body,
        author: authorFor(r, viewer),
        createdAt: r.createdAt,
        editedAt: r.editedAt,
        canEdit: r.authorId === viewer.id,
        canDelete: r.authorId === viewer.id || mod,
      }),
    ),
    canDelete: t.authorId === viewer.id || mod,
    canJoin: t.kind === 'SESSION' && t.startsAt !== null && Date.parse(t.startsAt) > Date.now(),
  };
}

// Later: GET /api/discussions/sessions/upcoming -> study sessions that haven't started, soonest first.
export async function listUpcomingSessions(): Promise<ThreadSummary[]> {
  const viewer = await getMe();
  await delay(250);
  const now = Date.now();
  return collegeThreads(viewer)
    .filter((t) => t.kind === 'SESSION' && t.startsAt !== null && Date.parse(t.startsAt) > now)
    .sort((a, b) => (a.startsAt ?? '').localeCompare(b.startsAt ?? ''))
    .map((t) => summarize(t, viewer));
}

// Later: POST /api/discussions -> 201 { id }
// Anyone can post any type. Discussions and sessions need a course code; announcements
// have none. Sessions also need a future start time and a place; the person who plans
// one is counted as going.
export async function createThread(input: NewThread): Promise<{ id: string }> {
  const viewer = await getMe();
  await delay(400);
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 1 || title.length > TITLE_MAX) throw new DiscussionError(400, `Give it a title of up to ${TITLE_MAX} characters.`);
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  if (input.kind !== 'DISCUSSION' && input.kind !== 'SESSION' && input.kind !== 'ANNOUNCEMENT') {
    throw new DiscussionError(400, 'Pick a type.');
  }
  // Discussions and sessions need a course; an announcement may name one (or be college-wide).
  const courseCode: string | null = (input.courseCode ?? '').trim().toUpperCase() || null;
  if (input.kind !== 'ANNOUNCEMENT' && !courseCode) throw new DiscussionError(400, 'Use a course code like CS301.');
  if (courseCode && !COURSE_CODE.test(courseCode)) throw new DiscussionError(400, 'Use a course code like CS301.');
  let startsAt: string | null = null;
  let place: string | null = null;
  if (input.kind === 'SESSION') {
    const when = Date.parse(input.startsAt ?? '');
    if (Number.isNaN(when) || when <= Date.now()) throw new DiscussionError(400, 'Pick a date and time in the future.');
    place = (input.place ?? '').trim();
    if (place.length < 1 || place.length > PLACE_MAX) throw new DiscussionError(400, `Say where, in up to ${PLACE_MAX} characters.`);
    startsAt = new Date(when).toISOString();
  }
  const t: MockThread = {
    id: `d${Date.now()}`,
    collegeId: collegeOf(viewer),
    kind: input.kind,
    courseCode,
    title,
    body,
    authorId: viewer.id,
    authorName: viewer.displayName,
    authorRole: viewer.role,
    createdAt: new Date().toISOString(),
    startsAt,
    place,
    goingOthers: 0,
  };
  mockThreads.unshift(t);
  if (t.kind === 'SESSION') mockGoing.add(`${t.id}|${viewer.id}`);
  return { id: t.id };
}

// Later: DELETE /api/discussions/:id -> 204. The author or a teacher. Replies go with it.
export async function deleteThread(id: string): Promise<void> {
  const viewer = await getMe();
  await delay(300);
  const t = findThread(viewer, id);
  if (t.authorId !== viewer.id && !isModerator(viewer.role)) throw new DiscussionError(403, "You can't delete this.");
  mockThreads.splice(mockThreads.indexOf(t), 1);
  for (let i = mockReplies.length - 1; i >= 0; i--) if (mockReplies[i].threadId === id) mockReplies.splice(i, 1);
  for (const key of [...mockGoing]) if (key.startsWith(`${id}|`)) mockGoing.delete(key);
}

// Later: POST /api/discussions/:id/replies -> 201
export async function createReply(threadId: string, text: string): Promise<void> {
  const viewer = await getMe();
  await delay(300);
  findThread(viewer, threadId);
  const body = text.trim();
  if (body.length < 1) throw new DiscussionError(400, 'Write a reply first.');
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  mockReplies.push({
    id: `r${Date.now()}`,
    threadId,
    body,
    authorId: viewer.id,
    authorName: viewer.displayName,
    authorRole: viewer.role,
    createdAt: new Date().toISOString(),
    editedAt: null,
  });
}

// Later: PATCH /api/discussions/:id/replies/:replyId { body } -> 204. The author only.
export async function updateReply(threadId: string, replyId: string, text: string): Promise<void> {
  const viewer = await getMe();
  await delay(250);
  findThread(viewer, threadId);
  const r = mockReplies.find((x) => x.id === replyId && x.threadId === threadId);
  if (!r) throw new DiscussionError(404, 'This reply was deleted.');
  if (r.authorId !== viewer.id) throw new DiscussionError(403, 'You can only edit your own replies.');
  const body = text.trim();
  if (body.length < 1) throw new DiscussionError(400, 'A reply needs some text. To remove it, delete it.');
  if (body.length > BODY_MAX) throw new DiscussionError(400, `Keep it under ${BODY_MAX} characters.`);
  if (body === r.body) return;
  r.body = body;
  r.editedAt = new Date().toISOString();
}

// Later: DELETE /api/discussions/:id/replies/:replyId -> 204. The author or a teacher.
export async function deleteReply(threadId: string, replyId: string): Promise<void> {
  const viewer = await getMe();
  await delay(250);
  findThread(viewer, threadId);
  const r = mockReplies.find((x) => x.id === replyId && x.threadId === threadId);
  if (!r) throw new DiscussionError(404, 'This reply was already deleted.');
  if (r.authorId !== viewer.id && !isModerator(viewer.role)) throw new DiscussionError(403, "You can't delete this.");
  mockReplies.splice(mockReplies.indexOf(r), 1);
}

// Later: PUT (join) / DELETE (leave) /api/discussions/:id/going -> 204. Repeating is
// harmless. Only for a study session that hasn't started.
export async function setGoing(threadId: string, on: boolean): Promise<void> {
  const viewer = await getMe();
  await delay(250);
  const t = findThread(viewer, threadId);
  if (t.kind !== 'SESSION' || !t.startsAt) throw new DiscussionError(400, 'Only study sessions can be joined.');
  if (Date.parse(t.startsAt) <= Date.now()) throw new DiscussionError(400, 'This session has already started.');
  const key = `${threadId}|${viewer.id}`;
  if (on) mockGoing.add(key);
  else mockGoing.delete(key);
}
