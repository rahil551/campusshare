import { Link } from 'react-router';
import type { ThreadSummary } from '../../types';
import { ClockIcon, MapPinIcon, MessageIcon, PinIcon, UsersIcon } from '../../components/icons';
import { formatWhen } from '../../format';
import { ui } from '../../ui';
import AuthorLine from './AuthorLine';
import { chipBase, KIND } from './labels';

// One row on the board. The whole card is a link to the thread.
export default function ThreadCard({ thread: t, pinned }: { thread: ThreadSummary; pinned: boolean }) {
  return (
    <Link
      to={`/discuss/${t.id}`}
      className={`block rounded-[20px] border-[1.5px] border-ink p-4 transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0 sm:p-5 ${ui.focus} ${
        pinned ? 'bg-mist' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {pinned && (
          <span className={`${chipBase} border-ink bg-white`}>
            <PinIcon className="h-3.5 w-3.5" />
            Pinned
          </span>
        )}
        <span className={`${chipBase} ${KIND[t.kind].chip}`}>{KIND[t.kind].label}</span>
        {t.courseCode && <span className={`${chipBase} border-ink bg-white tabular-nums`}>{t.courseCode}</span>}
      </div>

      <h2 className="mt-3 text-lg leading-snug font-extrabold tracking-tight text-pretty wrap-anywhere">{t.title}</h2>
      {t.session && (
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
          <span className="flex items-center gap-1.5">
            <ClockIcon className="h-4 w-4" />
            <time dateTime={t.session.startsAt}>{formatWhen(t.session.startsAt)}</time>
          </span>
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPinIcon className="h-4 w-4 shrink-0" />
            <span className="wrap-anywhere">{t.session.place}</span>
          </span>
        </p>
      )}
      {t.excerpt && <p className="mt-1 line-clamp-2 text-[15px] text-muted wrap-anywhere">{t.excerpt}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <AuthorLine author={t.author} at={t.createdAt} small />
        <span className="flex items-center gap-4 text-sm font-bold tabular-nums">
          {t.session && (
            <span className="flex items-center gap-1.5">
              <UsersIcon className="h-4 w-4" />
              {t.session.going} going
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <MessageIcon className="h-4 w-4" />
            {t.replyCount}
            <span className="sr-only">{t.replyCount === 1 ? 'reply' : 'replies'}</span>
          </span>
        </span>
      </div>
    </Link>
  );
}
