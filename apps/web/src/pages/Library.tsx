import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { countNewPastPapers, listPublicFiles } from '../api/files';
import type { PublicFilters } from '../api/files';
import { YEARS } from '../constants';
import LibraryCard from '../components/LibraryCard';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Select from '../components/Select';
import { BookIcon, FileIcon, SearchIcon, UploadIcon } from '../components/icons';
import { useDebouncedValue } from '../hooks';
import { useCollegeName } from '../college';
import { ui } from '../ui';

type Sort = NonNullable<PublicFilters['sort']>;

const chip = (selected: boolean) =>
  `flex min-h-11 items-center rounded-full border-[1.5px] border-ink px-4 text-sm font-bold whitespace-nowrap tabular-nums transition-colors ${ui.focus} ${
    selected ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist'
  }`;

export default function Library() {
  const collegeName = useCollegeName();
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [pastPapersOnly, setPastPapersOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('downloads');

  const search = useDebouncedValue(q.trim());
  const filtered = Boolean(search || subject || year || pastPapersOnly);

  // Every subject's count comes from the same list, so the subject itself is filtered here,
  // not by the request: the chips can then show how many files each subject has.
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ['files', 'public', { q: search, year, pastPapersOnly, sort }],
    queryFn: () =>
      listPublicFiles({ q: search, year: year ? Number(year) : undefined, pastPapersOnly: pastPapersOnly || undefined, sort }),
    placeholderData: keepPreviousData,
  });
  const newPastPapers = useQuery({ queryKey: ['files', 'new-past-papers'], queryFn: countNewPastPapers });

  const all = useMemo(() => data ?? [], [data]);
  const subjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of all) counts.set(f.subject, (counts.get(f.subject) ?? 0) + 1);
    // Keep the chosen subject as a chip even when nothing matches it any more.
    if (subject && !counts.has(subject)) counts.set(subject, 0);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [all, subject]);
  const files = subject ? all.filter((f) => f.subject === subject) : all;

  function clearFilters() {
    setQ('');
    setSubject('');
    setYear('');
    setPastPapersOnly(false);
  }

  const fresh = newPastPapers.data ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title="Library" description={`Notes and past papers shared by students at ${collegeName}.`} />
        {fresh > 0 && (
          <p className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-emerald-ink bg-mint px-3.5 py-1.5 text-sm font-bold text-emerald-ink tabular-nums">
            <FileIcon className="h-4 w-4" />
            {fresh} past {fresh === 1 ? 'paper' : 'papers'} added this week
          </p>
        )}
      </div>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 space-y-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_16rem]">
          <div className="relative">
            <label htmlFor="q" className="sr-only">
              Search by title or course code
            </label>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" />
            <input
              id="q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title or course code, e.g. CS301"
              className={`${ui.inputBase} min-h-13 rounded-full py-3 pr-5 pl-12 text-base sm:text-[17px]`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 md:contents">
            <div>
              <label htmlFor="year" className="sr-only">
                Year
              </label>
              <Select id="year" value={year} onChange={(e) => setYear(e.target.value)} className="[&_select]:min-h-13 [&_select]:rounded-full">
                <option value="">All years</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="sort" className="sr-only">
                Sort
              </label>
              <Select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="[&_select]:min-h-13 [&_select]:rounded-full">
                <option value="downloads">Sort: Most downloaded</option>
                <option value="newest">Sort: Newest</option>
              </Select>
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Subject"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          <button type="button" aria-pressed={!subject} onClick={() => setSubject('')} className={chip(!subject)}>
            All · {all.length}
          </button>
          {subjects.map(([s, count]) => (
            <button
              key={s}
              type="button"
              aria-pressed={subject === s}
              onClick={() => setSubject(subject === s ? '' : s)}
              className={chip(subject === s)}
            >
              {s} · {count}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={pastPapersOnly}
            onClick={() => setPastPapersOnly(!pastPapersOnly)}
            className={`flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-sm font-bold whitespace-nowrap transition-colors ${ui.focus} ${
              pastPapersOnly ? 'border-ink bg-ink text-white' : 'border-dashed border-ink bg-white text-ink hover:bg-mist'
            }`}
          >
            Past papers only
          </button>
        </div>
      </form>

      <div className="mt-6 flex min-h-6 items-center justify-between gap-3">
        {!isPending && !isError && (
          <p className="text-sm font-bold tabular-nums" aria-live="polite">
            {isPlaceholderData ? 'Searching…' : `${files.length} ${files.length === 1 ? 'file' : 'files'}`}
          </p>
        )}
        {filtered && (
          <button type="button" onClick={clearFilters} className={`text-sm ${ui.link}`}>
            Clear filters
          </button>
        )}
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading files">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`h-60 ${ui.skeleton}`} />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title="No files match"
              action={
                <button type="button" onClick={clearFilters} className={ui.outline}>
                  Clear search and filters
                </button>
              }
            >
              Try another word, subject or year.
            </EmptyState>
          ) : (
            <EmptyState
              icon={<BookIcon className="h-6 w-6" />}
              title="Nothing shared with you yet"
              action={
                <Link to="/upload" className={ui.primary}>
                  <UploadIcon className="h-5 w-5" />
                  Upload the first file
                </Link>
              }
            >
              Notes and past papers appear here when students share them.
            </EmptyState>
          )
        ) : (
          <ul
            className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''} transition-opacity`}
          >
            {files.map((f) => (
              <li key={f.id}>
                <LibraryCard file={f} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
