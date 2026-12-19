import { useEffect, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import type { Achievement, ReactionKind } from '../../types';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '../../components/icons';
import { ui } from '../../ui';
import AchievementCard from './AchievementCard';
import { EASE, useSwipe } from './useSwipe';

// When this many cards or fewer are left, fetch the next page.
const PREFETCH_AT = 3;

// The two cards behind the top one (spec: "the stack").
const BEHIND = ['translateY(15px) scale(.94)', 'translateY(30px) scale(.88)'];

type Props = {
  items: Achievement[];
  index: number;
  onIndexChange: (index: number) => void;
  hasMore: boolean;
  loadingMore: boolean;
  loadMoreFailed: boolean;
  loadMore: () => void;
  onReact: (id: string, kind: ReactionKind, on: boolean) => void;
  collegeName: string;
};

export default function SwipeDeck({
  items,
  index,
  onIndexChange,
  hasMore,
  loadingMore,
  loadMoreFailed,
  loadMore,
  onReact,
  collegeName,
}: Props) {
  const deckRef = useRef<HTMLElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const total = items.length;
  const atEnd = index >= total;

  // Don't wrap around: stop at the first card and at the end card.
  const go = (to: number) => {
    const next = Math.max(0, Math.min(to, total));
    if (next === index) return;
    // The focused reaction button is about to disappear with its card: keep focus in the deck.
    if (stackRef.current?.contains(document.activeElement)) deckRef.current?.focus();
    onIndexChange(next);
  };
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  const swipe = useSwipe(next, prev);

  // Load the next page when 3 cards remain (not again after a failure: that waits for Try again).
  useEffect(() => {
    if (hasMore && !loadingMore && !loadMoreFailed && total - index <= PREFETCH_AT) loadMore();
  }, [hasMore, loadingMore, loadMoreFailed, total, index, loadMore]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
  };

  // The top card and the two behind it. Past the last card comes the end card.
  const slots: { key: string; depth: number; node: ReactNode }[] = [];
  for (let depth = 0; depth < 3; depth++) {
    const i = index + depth;
    if (i < total) {
      const a = items[i];
      slots.push({
        key: a.id,
        depth,
        node: <AchievementCard achievement={a} onReact={(kind, on) => onReact(a.id, kind, on)} />,
      });
    } else if (i === total) {
      slots.push({
        key: 'end',
        depth,
        node: (
          <EndCard
            state={!hasMore ? 'done' : loadMoreFailed ? 'failed' : 'loading'}
            total={total}
            collegeName={collegeName}
            onRestart={() => go(0)}
            onRetry={loadMore}
          />
        ),
      });
      break;
    }
  }

  const announce = atEnd
    ? hasMore
      ? 'Loading more achievements'
      : "You're all caught up"
    : `Achievement ${index + 1} of ${total}: ${items[index].title}`;

  return (
    <section
      ref={deckRef}
      aria-label="Achievements, one at a time"
      aria-roledescription="deck"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={`rounded-[28px] ${ui.focus}`}
    >
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div ref={stackRef} className="relative h-[550px] select-none">
        {slots
          .slice()
          .reverse()
          .map(({ key, depth, node }) => {
            const top = depth === 0;
            const style: CSSProperties = top
              ? swipe.style
              : { transform: BEHIND[depth - 1], transition: swipe.reduced ? 'none' : EASE };
            return (
              <div
                key={key}
                className="absolute inset-x-0 top-0 h-[520px] origin-bottom"
                style={style}
                inert={!top}
                aria-hidden={!top || undefined}
                {...(top ? swipe.handlers : {})}
              >
                {node}
              </div>
            );
          })}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={prev}
          disabled={index === 0}
          aria-label="Previous achievement"
          className={`flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] border-ink bg-white text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white ${ui.focus}`}
        >
          <ArrowLeftIcon className="h-6 w-6" />
        </button>
        <p className="text-sm font-bold tabular-nums">
          {atEnd ? `${total} of ${total}` : `${index + 1} of ${total}`}
        </p>
        <button
          type="button"
          onClick={next}
          disabled={atEnd}
          aria-label="Next achievement"
          className={`flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] border-ink bg-emerald text-emerald-ink transition-colors hover:bg-[#00965f] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-emerald ${ui.focus}`}
        >
          <ArrowRightIcon className="h-6 w-6" />
        </button>
      </div>
      <p className="mt-2 text-center text-[13px] text-muted">Drag the card left for the next one, right to go back.</p>
    </section>
  );
}

function EndCard({
  state,
  total,
  collegeName,
  onRestart,
  onRetry,
}: {
  state: 'done' | 'loading' | 'failed';
  total: number;
  collegeName: string;
  onRestart: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="flex h-[520px] flex-col items-center justify-center gap-2 rounded-[28px] border-[1.5px] border-ink bg-white p-6 text-center">
      {state === 'loading' ? (
        <>
          <span className={`h-16 w-16 rounded-full ${ui.skeleton}`} />
          <p className="mt-3 text-lg font-extrabold">Loading more…</p>
        </>
      ) : state === 'failed' ? (
        <>
          <p className="text-[28px] leading-[1.06] font-extrabold tracking-tight">Couldn't load more achievements.</p>
          <button type="button" onClick={onRetry} className={`mt-4 ${ui.primary}`}>
            Try again
          </button>
        </>
      ) : (
        <>
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-ink bg-mint text-emerald-ink">
            <CheckIcon className="h-8 w-8" />
          </span>
          <p className="mt-3 text-[28px] leading-[1.06] font-extrabold tracking-tight">You're all caught up</p>
          <p className="text-muted">
            You've seen all {total} achievements from {collegeName}.
          </p>
          <button type="button" onClick={onRestart} className={`mt-4 ${ui.primary}`}>
            Start again
          </button>
        </>
      )}
    </div>
  );
}
