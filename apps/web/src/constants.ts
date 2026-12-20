import type { Programme } from './types';

// Suggestions for the Library filter. On upload, the subject is typed freely.
export const SUBJECTS = [
  'Computer Networks',
  'Data Structures',
  'DBMS',
  'Mathematics',
  'Operating Systems',
];

// Year of study a file is for (1st to 4th year).
export const YEARS = [1, 2, 3, 4];

// years: how many years the programme lasts (the year-of-study choices).
export const PROGRAMMES: { value: Programme; label: string; years: number }[] = [
  { value: 'BTECH', label: 'B.Tech', years: 4 },
  { value: 'MTECH', label: 'M.Tech', years: 2 },
  { value: 'PHD', label: 'PhD', years: 5 },
];
