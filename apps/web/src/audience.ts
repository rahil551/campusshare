// Who can see a file: labels and the rule that decides it.
import { PROGRAMMES } from './constants';
import type { Access, Audience, FileItem, Profile, Programme } from './types';

export const EVERYONE: Audience = { programme: null, yearOfStudy: null };

export function programmeLabel(programme: Programme): string {
  return PROGRAMMES.find((p) => p.value === programme)?.label ?? programme;
}

// How many year-of-study choices to offer: the programme's length, or the
// longest programme when the file is for every programme.
export function maxYearOfStudy(programme: Programme | null): number {
  if (programme) return PROGRAMMES.find((p) => p.value === programme)?.years ?? 1;
  return Math.max(...PROGRAMMES.map((p) => p.years));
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

// Short label for chips: "Private", "All students", "B.Tech", "2nd year", "B.Tech · 2nd year".
export function accessChipLabel({ visibility, audience }: Access): string {
  if (visibility === 'PRIVATE') return 'Private';
  const parts = [
    audience.programme ? programmeLabel(audience.programme) : null,
    audience.yearOfStudy ? `${ordinal(audience.yearOfStudy)} year` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'All students';
}

// Sentence for summaries: "Only you", "All students at NITM", "2nd-year B.Tech students".
export function describeAccess({ visibility, audience }: Access, collegeName: string): string {
  if (visibility === 'PRIVATE') return 'Only you';
  const { programme, yearOfStudy } = audience;
  if (!programme && !yearOfStudy) return `All students at ${collegeName}`;
  const year = yearOfStudy ? `${ordinal(yearOfStudy)}-year ` : '';
  const who = programme === 'PHD' ? 'PhD scholars' : programme ? `${programmeLabel(programme)} students` : 'students';
  return `${year}${who}`;
}

// The rule: owners always see their files; others see PUBLIC, READY files
// whose audience matches their programme and year of study.
export function canSee(file: FileItem, viewer: Pick<Profile, 'id' | 'programme' | 'semester'>): boolean {
  if (file.ownerId === viewer.id) return true;
  if (file.visibility !== 'PUBLIC' || file.status !== 'READY') return false;
  const { programme, yearOfStudy: year } = file.audience;
  if (programme && programme !== viewer.programme) return false;
  if (year && year !== yearOfStudy(viewer.semester)) return false;
  return true;
}
