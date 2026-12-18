import type { Programme } from './types';

export const COLLEGE_NAME = 'NITM';
// Only emails at exactly this domain can sign in, e.g. t24cs001@nitm.ac.in.
export const COLLEGE_DOMAIN = 'nitm.ac.in';

export const SUBJECTS = [
  'Computer Networks',
  'Data Structures',
  'DBMS',
  'Mathematics',
  'Operating Systems',
];

export const YEARS = [2026, 2025, 2024, 2023];

// years: how many years the programme lasts (the year-of-study choices).
export const PROGRAMMES: { value: Programme; label: string; years: number }[] = [
  { value: 'BTECH', label: 'B.Tech', years: 4 },
  { value: 'MTECH', label: 'M.Tech', years: 2 },
  { value: 'PHD', label: 'PhD', years: 5 },
];
