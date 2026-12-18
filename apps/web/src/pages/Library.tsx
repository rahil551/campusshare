import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listPublicFiles } from '../api/files';
import { SUBJECTS, YEARS } from '../constants';
import FileCard from '../components/FileCard';
import LoadError from '../components/LoadError';
import { useDebouncedValue } from '../hooks';

const field = 'rounded-md border border-gray-300 bg-white px-3 py-2';

export default function Library() {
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
      <h1 className="text-2xl font-semibold">Library</h1>
      <p className="mt-1 text-sm text-gray-600">Public notes and past papers from your college.</p>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-wrap gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label htmlFor="q" className="text-sm font-medium">Search</label>
          <input
            id="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Title or course code, e.g. CS301"
            className={field}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="subject" className="text-sm font-medium">Subject</label>
          <select id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} className={field}>
            <option value="">All subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="year" className="text-sm font-medium">Year</label>
          <select id="year" value={year} onChange={(e) => setYear(e.target.value)} className={field}>
            <option value="">All years</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </form>

      {!isPending && !isError && (
        <p className="mt-4 text-sm text-gray-600" aria-live="polite">
          {isPlaceholderData ? 'Searching…' : `${files.length} ${files.length === 1 ? 'file' : 'files'}`}
        </p>
      )}

      <div className="mt-3">
        {isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading files">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-32 rounded-lg bg-gray-200 motion-safe:animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
            {filtered ? (
              <>
                <p>No files match your search.</p>
                <button type="button" onClick={clearFilters} className="mt-2 font-medium text-blue-700 underline">
                  Clear search and filters
                </button>
              </>
            ) : (
              <>
                <p>Nobody has shared a file with you yet.</p>
                <Link to="/upload" className="mt-2 inline-block font-medium text-blue-700 underline">
                  Be the first: upload notes or a past paper
                </Link>
              </>
            )}
          </div>
        ) : (
          <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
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
