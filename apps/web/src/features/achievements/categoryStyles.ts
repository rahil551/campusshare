// Fixed colours per category (spec, section 2), so a category is recognisable at a glance.
// Full class names only, so Tailwind finds them.
import type { AchievementCategory } from '../../types';

export type CategoryStyle = {
  label: string;
  card: string; // card background and text
  pill: string; // category pill
  // Reaction pill, not reacted: outline and icon in the card's text colour.
  outline: string;
  // Reacted: filled with the card's text colour, icon and count in the card's background colour.
  reacted: string;
  // Focus ring that shows on this card's background.
  focus: string;
};

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2';

export const CATEGORY_STYLES: Record<AchievementCategory, CategoryStyle> = {
  HACKATHON: {
    label: 'Hackathon',
    card: 'bg-emerald text-emerald-ink',
    pill: 'bg-emerald-ink text-[#d6f5e6]',
    outline: 'border-emerald-ink text-emerald-ink hover:bg-emerald-ink/10',
    reacted: 'border-emerald-ink bg-emerald-ink text-emerald',
    focus: `${focus} focus-visible:outline-emerald-ink`,
  },
  RESEARCH: {
    label: 'Research',
    card: 'bg-ink text-white',
    pill: 'bg-white text-ink',
    outline: 'border-white text-white hover:bg-white/10',
    reacted: 'border-white bg-white text-ink',
    focus: `${focus} focus-visible:outline-white`,
  },
  SPORTS: {
    label: 'Sports',
    card: 'bg-pink text-pink-ink',
    pill: 'bg-pink-ink text-pink',
    outline: 'border-pink-ink text-pink-ink hover:bg-pink-ink/10',
    reacted: 'border-pink-ink bg-pink-ink text-pink',
    focus: `${focus} focus-visible:outline-pink-ink`,
  },
  INTERNSHIP: {
    label: 'Internship',
    card: 'bg-mist text-ink',
    pill: 'bg-ink text-mist',
    outline: 'border-ink text-ink hover:bg-ink/10',
    reacted: 'border-ink bg-ink text-mist',
    focus: `${focus} focus-visible:outline-ink`,
  },
  PROJECT: {
    label: 'Project',
    card: 'bg-mist text-ink',
    pill: 'bg-ink text-mist',
    outline: 'border-ink text-ink hover:bg-ink/10',
    reacted: 'border-ink bg-ink text-mist',
    focus: `${focus} focus-visible:outline-ink`,
  },
  CULTURAL: {
    label: 'Cultural',
    card: 'bg-mint text-emerald-ink',
    pill: 'bg-emerald-ink text-mint',
    outline: 'border-emerald-ink text-emerald-ink hover:bg-emerald-ink/10',
    reacted: 'border-emerald-ink bg-emerald-ink text-mint',
    focus: `${focus} focus-visible:outline-emerald-ink`,
  },
};

export const CATEGORIES = Object.keys(CATEGORY_STYLES) as AchievementCategory[];
