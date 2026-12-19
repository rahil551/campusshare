// Achievements for the swipe deck. Returns mock data for now; when the User service
// and the BFF routes exist, only this file changes (see the comments for each route).
import type { Achievement, AchievementPage, NewAchievement, ReactionKind } from '../types';
import { UnauthorizedError } from './errors';
import { currentCollege, MOCK_COLLEGES, mockUser } from './mock';
import { mockAchievements, mockMyReactions } from './mockAchievements';
import type { MockAchievement } from './mockAchievements';
import { LIVE } from './mode';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const PAGE_SIZE = 20;
export const TITLE_MAX = 80;
export const DETAIL_MAX = 160;
export const POSTS_PER_DAY = 5;

// The API answers 404 for a post from another college, and 429 past 5 posts a day.
export class AchievementError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'AchievementError';
    this.status = status;
  }
}

// Like the User service: the college always comes from the session, never the request.
// Live mode: sign-in is real, but achievements have no backend yet, so it shows the
// demo college's sample posts (same as the file screens).
function collegeId(): string {
  const college = LIVE ? MOCK_COLLEGES[0] : currentCollege();
  if (!college) throw new UnauthorizedError();
  return college.id;
}

function collegePosts(): MockAchievement[] {
  const id = collegeId();
  return mockAchievements
    .filter((a) => a.collegeId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function findPost(id: string): MockAchievement {
  const post = collegePosts().find((a) => a.id === id);
  if (!post) throw new AchievementError(404, 'Not found');
  return post;
}

const KINDS: ReactionKind[] = ['LOVE', 'FIRE', 'STAR', 'CHEER'];

function toDto(a: MockAchievement): Achievement {
  const mine = Object.fromEntries(KINDS.map((k) => [k, mockMyReactions.has(`${a.id}|${k}`)])) as Record<ReactionKind, boolean>;
  const counts = Object.fromEntries(KINDS.map((k) => [k, a.others[k] + (mine[k] ? 1 : 0)])) as Record<ReactionKind, number>;
  return {
    id: a.id,
    category: a.category,
    title: a.title,
    detail: a.detail,
    achievedOn: a.achievedOn,
    createdAt: a.createdAt,
    author: { id: a.authorId, name: a.authorName, branch: a.authorBranch },
    hasProof: a.hasProof,
    counts,
    mine,
  };
}

// Today in the student's own time zone, as 'YYYY-MM-DD'.
export function today(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Later: GET /api/achievements?cursor=<id>&limit=20
// Newest first, own college only. nextCursor is the last id, or null on the last page.
export async function listAchievements(cursor: string | null, limit = PAGE_SIZE): Promise<AchievementPage> {
  await delay(400);
  const posts = collegePosts();
  const start = cursor ? posts.findIndex((a) => a.id === cursor) + 1 : 0;
  const page = posts.slice(start, start + limit);
  const more = start + limit < posts.length;
  return { items: page.map(toDto), nextCursor: more ? page[page.length - 1].id : null };
}

// Later: POST /api/achievements -> 201 with the new achievement.
// The author and college come from the session. Same checks as the service's Zod schema.
export async function createAchievement(input: NewAchievement): Promise<Achievement> {
  await delay(500);
  const college = collegeId();
  const title = input.title.trim();
  const detail = input.detail?.trim() || null;
  if (title.length < 1 || title.length > TITLE_MAX) throw new AchievementError(400, `Give it a title of up to ${TITLE_MAX} characters.`);
  if (detail && detail.length > DETAIL_MAX) throw new AchievementError(400, `Keep the description under ${DETAIL_MAX} characters.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.achievedOn) || input.achievedOn > today()) {
    throw new AchievementError(400, "The date can't be in the future.");
  }
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const recent = mockAchievements.filter((a) => a.authorId === mockUser().id && Date.parse(a.createdAt) > since).length;
  if (recent >= POSTS_PER_DAY) {
    throw new AchievementError(429, `You can post ${POSTS_PER_DAY} achievements a day. Try again tomorrow.`);
  }
  const post: MockAchievement = {
    id: `a${Date.now()}`,
    collegeId: college,
    authorId: mockUser().id,
    authorName: mockUser().displayName,
    authorBranch: null,
    category: input.category,
    title,
    detail,
    achievedOn: input.achievedOn,
    hasProof: false,
    createdAt: new Date().toISOString(),
    others: { LOVE: 0, FIRE: 0, STAR: 0, CHEER: 0 },
  };
  mockAchievements.unshift(post);
  return toDto(post);
}

// Later: PUT /api/achievements/:id/reactions/:kind -> 204. Adding twice is fine.
export async function addReaction(id: string, kind: ReactionKind): Promise<void> {
  await delay(250);
  findPost(id);
  mockMyReactions.add(`${id}|${kind}`);
}

// Later: DELETE /api/achievements/:id/reactions/:kind -> 204. Removing twice is fine.
export async function removeReaction(id: string, kind: ReactionKind): Promise<void> {
  await delay(250);
  findPost(id);
  mockMyReactions.delete(`${id}|${kind}`);
}
