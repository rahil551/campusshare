import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { useRevise } from '../revise';
import type { ReviseItem } from '../revise';

export default function Revise() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const { items, remove, toggleDone, clearDone } = useRevise(me.data?.email);

  const doneCount = items.filter((i) => i.done).length;
  const percent = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  // Group by subject, subjects A to Z, oldest-added first inside each.
  const bySubject = new Map<string, ReviseItem[]>();
  for (const item of [...items].sort((a, b) => a.addedAt.localeCompare(b.addedAt))) {
    bySubject.set(item.subject, [...(bySubject.get(item.subject) ?? []), item]);
  }
  const subjects = [...bySubject.keys()].sort((a, b) => a.localeCompare(b));

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Revise</h1>
      <p className="mt-1 text-sm text-gray-600">
        Your revision list. Tick a file when you've revised it. Saved on this device.
      </p>

      {items.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
          <p>Nothing to revise yet.</p>
          <p className="mt-1">
            Open a file in the <Link to="/" className="font-medium text-blue-700 underline">Library</Link> or{' '}
            <Link to="/crunch" className="font-medium text-blue-700 underline">Exam Crunch</Link> and press{' '}
            <span className="font-medium">Add to Revise</span>.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">
                {doneCount} of {items.length} revised
              </span>
              {doneCount > 0 && (
                <button type="button" onClick={clearDone} className="font-medium text-blue-700 hover:underline">
                  Clear revised files
                </button>
              )}
            </div>
            <div
              role="progressbar"
              aria-label="Revision progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"
            >
              <div className="h-full bg-green-600 motion-safe:transition-all" style={{ width: `${percent}%` }} />
            </div>
          </div>

          {subjects.map((subject, index) => (
            <section key={subject} className="mt-6" aria-labelledby={`revise-subject-${index}`}>
              <h2 id={`revise-subject-${index}`} className="text-sm font-semibold text-gray-700">{subject}</h2>
              <ul className="mt-2 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
                {bySubject.get(subject)!.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                    <label className="flex min-w-48 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleDone(item.id)}
                        className="h-4 w-4"
                      />
                      <span className={item.done ? 'text-gray-500 line-through' : ''}>
                        <span className="font-medium">{item.title}</span>
                        <span className="ml-2 text-sm text-gray-600">{item.courseCode}</span>
                      </span>
                    </label>
                    <Link to={`/files/${item.id}`} className="text-sm font-medium text-blue-700 hover:underline">
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.title} from Revise`}
                      className="text-sm font-medium text-gray-600 hover:text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
