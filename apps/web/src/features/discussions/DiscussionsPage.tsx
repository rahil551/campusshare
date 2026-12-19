import { useState } from 'react';
import { Link } from 'react-router';
import type { ThreadFilters } from '../../api/discussions';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import PageHeader from '../../components/PageHeader';
import { MessageIcon, PlusIcon, SearchIcon } from '../../components/icons';
import { useCollegeName } from '../../college';
import { useDebouncedValue } from '../../hooks';
import { ui } from '../../ui';
import { useThreads } from './api';
import ThreadCard from './ThreadCard';

type Show = NonNullable<ThreadFilters['show']>;

const SHOWS: { value: Show; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'discussions', label: 'Discussions' },
  { value: 'sessions', label: 'Study sessions' },
  { value: 'announcements', label: 'Announcements' },
];

export default function DiscussionsPage() {
  const collegeName = useCollegeName();
  const [q, setQ] = useState('');
  const [show, setShow] = useState<Show>('all');

  const search = useDebouncedValue(q.trim());
  const filtered = Boolean(search || show !== 'all');

  const { data, isPending, isError, refetch, isPlaceholderData } = useThreads({ q: search, show });
  const threads = data ?? [];

  function clearFilters() {
    setQ('');
    setShow('all');
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Discussions"
        description={`Ask about coursework and talk it through with students and teachers at ${collegeName}.`}
        action={
          <Link to="/discuss/new" className={ui.primary}>
            <PlusIcon className="h-5 w-5" />
            New post
          </Link>
        }
      />

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 space-y-3">
        <div className="relative">
          <label htmlFor="dq" className="sr-only">
            Search discussions
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" />
          <input
            id="dq"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search discussions"
            className={`${ui.inputBase} min-h-13 rounded-full py-3 pr-5 pl-12 text-[17px]`}
          />
        </div>
        <div role="group" aria-label="Show" className="flex gap-1 overflow-x-auto rounded-full bg-mist p-1">
          {SHOWS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={show === s.value}
              onClick={() => setShow(s.value)}
              className={`min-h-11 flex-1 shrink-0 rounded-full px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors sm:text-sm ${ui.focus} ${
                show === s.value ? 'bg-ink text-white' : 'text-ink hover:bg-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </form>

      <div className="mt-5 flex min-h-6 items-center justify-between gap-3">
        {!isPending && !isError && (
          <p className="text-sm font-bold tabular-nums" aria-live="polite">
            {isPlaceholderData ? 'Searching…' : `${threads.length} ${threads.length === 1 ? 'post' : 'posts'}`}
          </p>
        )}
        {filtered && (
          <button type="button" onClick={clearFilters} className={`text-sm ${ui.link}`}>
            Clear filters
          </button>
        )}
      </div>

      <div className="mt-3">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading discussions">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={`h-40 ${ui.skeleton}`} />
            ))}
          </div>
        ) : isError ? (
          <LoadError message="Couldn't load discussions." onRetry={() => refetch()} />
        ) : threads.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title="Nothing matches"
              action={
                <button type="button" onClick={clearFilters} className={ui.outline}>
                  Clear search and filters
                </button>
              }
            >
              {search
                ? 'Try another word.'
                : show === 'announcements'
                  ? 'No announcements yet.'
                  : show === 'sessions'
                    ? 'No study sessions yet.'
                    : 'No discussions yet.'}
            </EmptyState>
          ) : (
            <EmptyState
              icon={<MessageIcon className="h-6 w-6" />}
              title="No discussions yet"
              action={
                <Link to="/discuss/new" className={ui.primary}>
                  Start a discussion
                </Link>
              }
            >
              Questions about lectures, assignments or exams go here.
            </EmptyState>
          )
        ) : (
          <ul className="space-y-3">
            {threads.map((t) => (
              <li key={t.id}>
                <ThreadCard thread={t} pinned={show === 'all' && t.kind === 'ANNOUNCEMENT'} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
