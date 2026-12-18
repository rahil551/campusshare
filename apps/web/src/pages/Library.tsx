import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listPublicFiles } from '../api/files';
import { SUBJECTS, YEARS } from '../constants';
import FileCard from '../components/FileCard';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Select from '../components/Select';
import { BookIcon, SearchIcon, UploadIcon } from '../components/icons';
import { useDebouncedValue } from '../hooks';
import { useCollegeName } from '../college';
import { ui } from '../ui';

const chip = (selected: boolean) =>
  `flex min-h-10 items-center rounded-full border-[1.5px] border-ink px-4 text-sm font-bold whitespace-nowrap transition-colors ${ui.focus} ${
    selected ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist'
  }`;

export default function Library() {
  const collegeName = useCollegeName();
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');

  const search = useDebouncedValue(q.trim());
  const filtered = Boolean(search || subject || year);

  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ['files', 'public', { q: search, subject, year }],
    queryFn: () =>
      listPublicFiles({
        q: search,
        subject: subject || undefined,
        year: year ? Number(year) : undefined,
      }),
    placeholderData: keepPreviousData,
  });
  const files = data ?? [];

  function clearFilters() {
    setQ('');
    setSubject('');
    setYear('');
  }

  return (
    <div>
      <PageHeader
        title="Library"
        description={`Notes and past papers shared by students at ${collegeName}.`}
      />

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6 space-y-4">
        <div className="relative">
          <label htmlFor="q" className="sr-only">Search by title or course code</label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" />
          <input
            id="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title or course code"
            className={`${ui.inputBase} min-h-13 rounded-full py-3 pr-5 pl-12 text-[17px]`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Subject"
            className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            <button type="button" aria-pressed={!subject} onClick={() => setSubject('')} className={chip(!subject)}>
              All subjects
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={subject === s}
                onClick={() => setSubject(subject === s ? '' : s)}
                className={chip(subject === s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="w-full sm:w-44">
            <label htmlFor="year" className="sr-only">Year</label>
            <Select id="year" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">All years</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </div>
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
              <div key={i} className={`h-56 ${ui.skeleton}`} />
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
              Try another word, or a different subject or year.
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
                <FileCard file={f} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
