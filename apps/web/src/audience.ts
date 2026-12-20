// Who can see a file: labels and the rule that decides it.
import { PROGRAMMES } from './constants';
import type { Access, Audience, FileItem, Profile, Programme } from './types';

export const EVERYONE: Audience = { programmes: [], yearOfStudy: null };

export function programmeLabel(programme: Programme): string {
  return PROGRAMMES.find((p) => p.value === programme)?.label ?? programme;
}

// Programmes in the fixed order B.Tech, M.Tech, PhD, whatever order they were ticked in.
export function sortProgrammes(programmes: Programme[]): Programme[] {
  return PROGRAMMES.map((p) => p.value).filter((v) => programmes.includes(v));
}

// True when the file is limited to some programmes or one year (not every student).
export function isRestricted(audience: Audience): boolean {
  return audience.programmes.length > 0 || audience.yearOfStudy !== null;
}

// How many year-of-study choices to offer: the longest of the chosen programmes,
// or the longest programme of all when no programme is chosen.
export function maxYearOfStudy(programmes: Programme[]): number {
  const chosen = programmes.length ? PROGRAMMES.filter((p) => programmes.includes(p.value)) : PROGRAMMES;
  return Math.max(...chosen.map((p) => p.years));
}

// Semesters 1-2 are 1st year, 3-4 are 2nd year, and so on.
export function yearOfStudy(semester: number): number {
  return Math.ceil(semester / 2);
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}

// "B.Tech", "B.Tech and M.Tech", "B.Tech, M.Tech and PhD"
function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels.join('');
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

// Short label for chips: "Private", "Faculty only", "All students", "B.Tech + M.Tech", "PhD · 2nd year".
export function accessChipLabel({ visibility, audience }: Access): string {
  if (visibility === 'PRIVATE') return 'Private';
  if (visibility === 'FACULTY') return 'Faculty only';
  const parts = [
    audience.programmes.length ? sortProgrammes(audience.programmes).map(programmeLabel).join(' + ') : null,
    audience.yearOfStudy ? `${ordinal(audience.yearOfStudy)} year` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'All students';
}

// Sentence for summaries: "Only you", "Faculty and staff at ...", "All students at ...", "2nd-year B.Tech students".
export function describeAccess({ visibility, audience }: Access, collegeName: string): string {
  if (visibility === 'PRIVATE') return 'Only you';
  if (visibility === 'FACULTY') return `Faculty and staff at ${collegeName}`;
  const programmes = sortProgrammes(audience.programmes);
  const year = audience.yearOfStudy ? `${ordinal(audience.yearOfStudy)}-year ` : '';
  if (!programmes.length && !year) return `All students at ${collegeName}`;
  if (!programmes.length) return `${year}students`;
  if (programmes.length === 1 && programmes[0] === 'PHD') return `${year}PhD scholars`;
  return `${year}${joinLabels(programmes.map(programmeLabel))} students`;
}

// Same rule as file-svc, for screens that filter locally: owners always see their files;
// students see PUBLIC, READY files whose audience includes their programme and year.
// (Faculty-only files never reach students: the server doesn't send them.)
export function canSee(file: FileItem, viewer: Pick<Profile, 'id' | 'programme' | 'semester'>): boolean {
  if (file.ownerId === viewer.id) return true;
  if (file.visibility !== 'PUBLIC' || file.status !== 'READY') return false;
  const { programmes, yearOfStudy: year } = file.audience;
  if (programmes.length && (!viewer.programme || !programmes.includes(viewer.programme))) return false;
  if (year && (viewer.semester === null || year !== yearOfStudy(viewer.semester))) return false;
  return true;
}
