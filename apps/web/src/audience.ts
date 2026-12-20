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

export function programmeYear(audience: Audience, programme: Programme): number | null {
  const year = audience.yearsByProgramme?.[programme];
  return year === undefined ? audience.yearOfStudy : year;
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

function audienceLabels(audience: Audience): string[] {
  return sortProgrammes(audience.programmes).map((programme) => {
    const year = programmeYear(audience, programme);
    return year === null ? programmeLabel(programme) : `${programmeLabel(programme)} ${ordinal(year)} year`;
  });
}

export function accessChipLabel({ visibility, audience }: Access): string {
  if (visibility === 'PRIVATE') return 'Private';
  if (audience.programmes.length) return audienceLabels(audience).join(' + ');
  return audience.yearOfStudy ? `${ordinal(audience.yearOfStudy)} year` : 'All students';
}

export function describeAccess({ visibility, audience }: Access, collegeName: string): string {
  if (visibility === 'PRIVATE') return 'Only you';
  if (audience.programmes.length) return joinLabels(audienceLabels(audience));
  return audience.yearOfStudy ? `${ordinal(audience.yearOfStudy)}-year students` : `All students at ${collegeName}`;
}

// The rule: owners always see their files; others see PUBLIC, READY files
// whose audience includes their programme and matches their year of study.
export function canSee(file: FileItem, viewer: Pick<Profile, 'id' | 'programme' | 'semester'>): boolean {
  if (file.ownerId === viewer.id) return true;
  if (file.visibility !== 'PUBLIC' || file.status !== 'READY') return false;
  const { programmes } = file.audience;
  // A student who hasn't set their programme or semester can't match a limited audience.
  if (programmes.length && (!viewer.programme || !programmes.includes(viewer.programme))) return false;
  const year = programmes.length && viewer.programme
    ? programmeYear(file.audience, viewer.programme)
    : file.audience.yearOfStudy;
  if (year !== null && (viewer.semester === null || year !== yearOfStudy(viewer.semester))) return false;
  return true;
}
