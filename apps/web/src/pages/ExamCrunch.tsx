import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listCrunch } from '../api/files';
import LoadError from '../components/LoadError';
import ReviseButton from '../components/ReviseButton';
import { useDebouncedValue } from '../hooks';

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
      <h1 className="text-2xl font-semibold">Exam Crunch</h1>
      <p className="mt-1 text-sm text-gray-600">
        What your classmates downloaded most in the last 7 days. Start here when exams are close.
      </p>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 max-w-xs space-y-1">
        <label htmlFor="crunch-course" className="block text-sm font-medium">Course code</label>
        <input
          id="crunch-course"
          type="search"
          value={courseCode}
          onChange={(e) => setCourseCode(e.target.value)}
          placeholder="All courses, or e.g. CS301"
          autoCapitalize="characters"
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 uppercase placeholder:normal-case"
        />
      </form>

      <div className="mt-6">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading Exam Crunch">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-20 rounded-lg bg-gray-200 motion-safe:animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
            {code ? (
              <p>Nobody downloaded {code} files this week. Check the course code, or clear it to see every course.</p>
            ) : (
              <p>
                No downloads this week yet. Browse the{' '}
                <Link to="/" className="font-medium text-blue-700 underline">Library</Link> instead.
              </p>
            )}
          </div>
        ) : (
          <ol className={`space-y-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {files.map((f, i) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-gray-200 bg-white p-4"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-semibold text-blue-800"
                  aria-label={`Rank ${i + 1}`}
                >
                  {i + 1}
                </span>
                <div className="min-w-48 flex-1">
                  <Link to={`/files/${f.id}`} className="font-semibold hover:text-blue-700 hover:underline">
                    {f.title}
                  </Link>
                  <p className="text-sm text-gray-600">
                    {f.courseCode} · {f.subject} · {f.year}
                  </p>
                </div>
                <p className="text-sm font-medium text-gray-800">
                  {f.downloads} {f.downloads === 1 ? 'download' : 'downloads'} this week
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
