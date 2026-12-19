import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listCrunch } from '../api/files';
import LoadError from '../components/LoadError';
import ReviseButton from '../components/ReviseButton';
import EmptyState from '../components/EmptyState';
import { FireIcon, SearchIcon } from '../components/icons';
import { useDebouncedValue } from '../hooks';
import { ui } from '../ui';

// The top three ranks get the palette's three accent tones; the rest stay neutral.
const RANK_STYLES = ['bg-emerald text-emerald-ink', 'bg-mint text-emerald-ink', 'bg-pink text-pink-ink'];

export default function ExamCrunch() {
  const [courseCode, setCourseCode] = useState('');
  const code = useDebouncedValue(courseCode.trim().toUpperCase());

  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ['files', 'crunch', { code }],
    queryFn: () => listCrunch(code || undefined),
    placeholderData: keepPreviousData,
  });
  const files = data ?? [];

  return (
    <div>
      <section className="rounded-[28px] border-[1.5px] border-ink bg-emerald p-6 text-emerald-ink sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-ink bg-white text-ink">
              <FireIcon className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-[34px] leading-tight font-extrabold tracking-tight">Exam Crunch</h1>
            <p className="mt-1 font-medium">
              What your classmates downloaded most in the last 7 days. Start here when exams are close.
            </p>
          </div>

          <form role="search" onSubmit={(e) => e.preventDefault()} className="w-full space-y-1.5 sm:w-72">
            <label htmlFor="crunch-course" className="block text-sm font-bold">Course code</label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" />
              <input
                id="crunch-course"
                type="search"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="All courses, or e.g. CS301"
                autoCapitalize="characters"
                className={`${ui.inputBase} min-h-12 rounded-full py-2.5 pr-4 pl-12 text-base uppercase placeholder:normal-case`}
              />
            </div>
          </form>
        </div>
      </section>

      <div className="mt-8">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading Exam Crunch">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className={`h-24 ${ui.skeleton}`} />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          <EmptyState
            icon={<FireIcon className="h-6 w-6" />}
            title={code ? `Nothing for ${code} this week` : 'No downloads this week yet'}
            action={
              code ? (
                <button type="button" onClick={() => setCourseCode('')} className={ui.outline}>
                  Show every course
                </button>
              ) : (
                <Link to="/library" className={ui.primary}>Browse the Library</Link>
              )
            }
          >
            {code ? 'Check the course code, or clear it to see every course.' : 'Files show up here once students download them.'}
          </EmptyState>
        ) : (
          <ol className={`space-y-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {files.map((f, i) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] border-[1.5px] border-ink bg-white p-4 sm:p-5"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink text-xl font-extrabold tabular-nums ${
                    RANK_STYLES[i] ?? 'bg-mist text-ink'
                  }`}
                >
                  <span className="sr-only">Rank </span>
                  {i + 1}
                </span>
                <div className="min-w-48 flex-1">
                  <Link
                    to={`/files/${f.id}`}
                    className={`rounded text-lg leading-snug font-extrabold underline-offset-4 hover:underline ${ui.focus}`}
                  >
                    {f.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {f.courseCode} · {f.subject} · {f.year}
                  </p>
                </div>
                <p className="flex items-center gap-1.5 text-sm font-bold tabular-nums">
                  <FireIcon className="h-5 w-5" />
                  {f.downloads}
                  <span className="font-medium text-muted">{f.downloads === 1 ? 'download' : 'downloads'} this week</span>
                </p>
                <ReviseButton file={f} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
