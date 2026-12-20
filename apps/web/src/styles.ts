// Colour and label helpers for files, from the CampusShare palette.
import type { DocType, FileItem } from './types';

export type Tone = { bg: string; text: string; pillBg: string; pillText: string };

// Fixed tones, like the Achievements category colours, so a subject is
// recognisable at a glance. Text on each passes WCAG AA.
const TONES: Tone[] = [
  { bg: 'bg-emerald', text: 'text-emerald-ink', pillBg: 'bg-emerald-ink', pillText: 'text-[#d6f5e6]' },
  { bg: 'bg-ink', text: 'text-white', pillBg: 'bg-white', pillText: 'text-ink' },
  { bg: 'bg-pink', text: 'text-pink-ink', pillBg: 'bg-pink-ink', pillText: 'text-pink' },
  { bg: 'bg-mint', text: 'text-emerald-ink', pillBg: 'bg-emerald-ink', pillText: 'text-mint' },
  { bg: 'bg-mist', text: 'text-ink', pillBg: 'bg-ink', pillText: 'text-mist' },
];

const SUBJECT_TONES: Record<string, number> = {
  'Computer Networks': 1,
  'Data Structures': 0,
  DBMS: 3,
  Mathematics: 2,
  'Operating Systems': 4,
};

export function subjectTone(subject: string): Tone {
  const known = SUBJECT_TONES[subject];
  if (known !== undefined) return TONES[known];
  // Any other subject: pick a tone from its name, so it's always the same one.
  let hash = 0;
  for (const ch of subject) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

// "PDF", "DOCX", "PPTX", "PNG", "JPG"
export function fileKind(file: Pick<FileItem, 'originalName'>): string {
  const ext = file.originalName.split('.').pop()?.toUpperCase() ?? '';
  return ext === 'JPEG' ? 'JPG' : ext || 'FILE';
}

// "Priya Sharma" -> "PS", "meena" -> "ME"
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

// "End-sem paper", "Mid-sem paper", "Notes", "Other"
export const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: 'END_SEM', label: 'End-sem paper' },
  { value: 'MID_SEM', label: 'Mid-sem paper' },
  { value: 'NOTES', label: 'Notes' },
  { value: 'OTHER', label: 'Other' },
];

export function docTypeLabel(docType: DocType): string {
  return DOC_TYPES.find((d) => d.value === docType)?.label ?? 'Other';
}
