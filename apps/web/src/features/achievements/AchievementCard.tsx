import type { Achievement, ReactionKind } from '../../types';
import { initials } from '../../styles';
import { CheckIcon } from '../../components/icons';
import { CATEGORY_STYLES } from './categoryStyles';
import ReactionBar from './ReactionBar';

// The medal drawing from the spec (96×96, stroke 3, no fill).
function Medal({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M30 6h14l10 32-12 5z" />
      <path d="M66 6H52L42 38l12 5z" />
      <circle cx="48" cy="62" r="25" />
      <circle cx="48" cy="62" r="17" strokeDasharray="3 4" />
      <path d="M48 51l3.3 6.8 7.4 1-5.4 5.2 1.3 7.3L48 67.8l-6.6 3.5 1.3-7.3-5.4-5.2 7.4-1z" />
    </svg>
  );
}

// "2026-12-12" -> "12 Dec". Read as a calendar date, so no time zone can shift it.
function shortDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export type CardData = Pick<Achievement, 'category' | 'title' | 'detail' | 'achievedOn' | 'hasProof' | 'author' | 'counts' | 'mine'>;

// One achievement. "full" is the 520 px deck card; "compact" is the preview in the post form.
export default function AchievementCard({
  achievement: a,
  size = 'full',
  onReact,
}: {
  achievement: CardData;
  size?: 'full' | 'compact';
  onReact?: (kind: ReactionKind, on: boolean) => void;
}) {
  const style = CATEGORY_STYLES[a.category];
  const full = size === 'full';

  return (
    <article
      aria-label={a.title}
      className={`flex flex-col gap-2 overflow-hidden rounded-[28px] border-[1.5px] border-ink p-5 ${style.card} ${full ? 'h-[520px]' : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${style.pill}`}>{style.label}</span>
        <time dateTime={a.achievedOn} className="text-[13px] font-bold">
          {shortDate(a.achievedOn)}
        </time>
      </div>

      <Medal className={`mx-auto my-1 shrink-0 ${full ? 'h-28 w-28' : 'h-16 w-16'}`} />

      <h2
        className={`font-extrabold tracking-tight text-pretty ${full ? 'line-clamp-3 text-[28px] leading-[1.06]' : 'line-clamp-2 text-[22px] leading-[1.08]'}`}
      >
        {a.title}
      </h2>
      {a.detail && <p className={`text-base leading-[1.45] ${full ? 'line-clamp-3' : 'line-clamp-2'}`}>{a.detail}</p>}
      {a.hasProof && (
        <p className="flex items-center gap-1.5 text-[13px] font-bold">
          <CheckIcon className="h-4 w-4" />
          Certificate attached
        </p>
      )}

      <div className="min-h-2 flex-1" />

      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${style.pill}`}
        >
          {initials(a.author.name)}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate font-bold">{a.author.name}</p>
          {a.author.branch && <p className="truncate text-[13px]">{a.author.branch}</p>}
        </div>
      </div>

      <div className="mt-1">
        <ReactionBar achievement={a} style={style} onToggle={onReact} />
      </div>
    </article>
  );
}
