// Opening "New post" already filled in, e.g. from the Library's "Ask for it".
// The values travel as router state, not in the URL: what a student typed shouldn't
// end up in browser history or server logs.
import { COURSE_CODE, TITLE_MAX } from '../../api/discussions';

export type NewPostPrefill = { courseCode?: string; title?: string; kind?: 'ANNOUNCEMENT' };

// For <Link to={NEW_POST_PATH} state={...}>.
export const NEW_POST_PATH = '/discuss/new';

// Reads router state safely: anything unexpected is ignored.
export function readPrefill(state: unknown): { courseCode: string; title: string; announcement: boolean } {
  const s = (state ?? {}) as Record<string, unknown>;
  const code = typeof s.courseCode === 'string' ? s.courseCode.trim().toUpperCase() : '';
  const title = typeof s.title === 'string' ? s.title.trim().slice(0, TITLE_MAX) : '';
  // Only a request: the form still offers Announcement only to teachers.
  return { courseCode: COURSE_CODE.test(code) ? code : '', title, announcement: s.kind === 'ANNOUNCEMENT' };
}

// "Looking for past papers: CS301, 2024" from what the student searched for.
export function askTitle({
  search,
  subject,
  year,
  pastPapersOnly,
}: {
  search: string;
  subject: string;
  year: string;
  pastPapersOnly: boolean;
}): string {
  const what = pastPapersOnly ? 'past papers' : 'notes or past papers';
  const about = [search || subject, year].filter(Boolean).join(', ');
  return (about ? `Looking for ${what}: ${about}` : `Looking for ${what}`).slice(0, TITLE_MAX);
}

// A course code hidden in the search, e.g. "cs301" or "DBMS CS301 notes" -> "CS301".
export function courseCodeIn(text: string): string {
  for (const word of text.toUpperCase().split(/[^A-Z0-9]+/)) {
    if (COURSE_CODE.test(word)) return word;
  }
  return '';
}
