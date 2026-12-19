// Names and colours for post types and roles on the discussion board.
import type { Role, ThreadKind } from '../../types';

export const KIND: Record<ThreadKind, { label: string; chip: string }> = {
  DISCUSSION: { label: 'Discussion', chip: 'border-ink bg-mist text-ink' },
  SESSION: { label: 'Study session', chip: 'border-emerald-ink bg-mint text-emerald-ink' },
  ANNOUNCEMENT: { label: 'Announcement', chip: 'border-ink bg-ink text-white' },
};

// The badge next to a name. Students get none.
export function roleBadge(role: Role): string | null {
  if (role === 'FACULTY') return 'Teacher';
  if (role === 'STAFF') return 'Staff';
  if (role === 'ADMIN') return 'Admin';
  return null;
}

export const chipBase = 'inline-flex min-h-7 items-center gap-1 rounded-full border-[1.5px] px-2.5 text-[13px] font-bold whitespace-nowrap';
