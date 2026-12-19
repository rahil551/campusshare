import type { ReactNode } from 'react';
import type { Achievement, ReactionKind } from '../../types';
import type { CategoryStyle } from './categoryStyles';

// Icons from the spec: 24×24, stroke 2, round joins, filled when reacted.
const PATHS: Record<ReactionKind, ReactNode> = {
  LOVE: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" />,
  FIRE: (
    <path d="M12 21c-3.4 0-6-2.5-6-5.8 0-3.7 3-5.3 3.6-8.9 2.4 1.4 3.6 3.6 3.6 5.6 1-.6 1.7-1.8 1.9-3.1 2 1.7 2.9 3.8 2.9 6.4 0 3.3-2.6 5.8-6 5.8z" />
  ),
  STAR: <path d="M12 3.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 17l-5.4 3 1.2-6-4.5-4.2 6.1-.7z" />,
  CHEER: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v3M8.5 20h7" fill="none" />
    </>
  ),
};

const REACTIONS: { kind: ReactionKind; label: string }[] = [
  { kind: 'LOVE', label: 'Love' },
  { kind: 'FIRE', label: 'Fire' },
  { kind: 'STAR', label: 'Inspiring' },
  { kind: 'CHEER', label: 'Congrats' },
];

export function ReactionIcon({ kind, filled, className = 'h-[18px] w-[18px]' }: { kind: ReactionKind; filled: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {PATHS[kind]}
    </svg>
  );
}

// The four reaction pills, equal width, 44 px tall.
// onToggle is left out in the post preview, where the pills are only a picture.
export default function ReactionBar({
  achievement,
  style,
  onToggle,
}: {
  achievement: Pick<Achievement, 'counts' | 'mine'>;
  style: CategoryStyle;
  onToggle?: (kind: ReactionKind, on: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {REACTIONS.map(({ kind, label }) => {
        const on = achievement.mine[kind];
        const count = achievement.counts[kind];
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={on}
            aria-label={`${label}, ${count}`}
            onClick={() => onToggle?.(kind, !on)}
            className={`flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border-[1.5px] text-[15px] font-bold tabular-nums transition-colors duration-150 ${style.focus} ${
              on ? style.reacted : style.outline
            }`}
          >
            <ReactionIcon kind={kind} filled={on} />
            <span aria-hidden="true">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
