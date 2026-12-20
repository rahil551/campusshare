import { accessChipLabel, isRestricted } from '../audience';
import type { Access } from '../types';
import { CapIcon, LockIcon, UsersIcon } from './icons';

// Pill saying who can see a file: Private, All students, or e.g. "B.Tech + M.Tech · 2nd year".
export default function VisibilityChip({ access }: { access: Access }) {
  const isPrivate = access.visibility === 'PRIVATE';
  const restricted = !isPrivate && isRestricted(access.audience);
  const style = isPrivate
    ? 'border-ink bg-white text-ink'
    : restricted
      ? 'border-pink-ink bg-pink text-pink-ink'
      : 'border-ink bg-mint text-emerald-ink';
  const Icon = isPrivate ? LockIcon : restricted ? CapIcon : UsersIcon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-2xl border-[1.5px] px-2.5 py-0.5 text-xs font-bold max-w-full whitespace-normal ${style}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {accessChipLabel(access)}
    </span>
  );
}
