import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { useRevise } from '../revise';
import type { ReviseItem } from '../revise';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { ArrowRightIcon, BookmarkIcon, CheckIcon, TrashIcon } from '../components/icons';
import { subjectTone } from '../styles';
import { ui } from '../ui';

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
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Revise"
        description="Your revision list. Tick a file when you've revised it. Saved on this device."
      />

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<BookmarkIcon className="h-6 w-6" />}
            title="Nothing to revise yet"
            action={<Link to="/crunch" className={ui.primary}>See Exam Crunch</Link>}
          >
            Open a file in the Library or Exam Crunch and press <span className="font-bold text-ink">Add to Revise</span>.
          </EmptyState>
        </div>
      ) : (
        <>
          <section
            aria-label="Progress"
            className="mt-8 rounded-[28px] border-[1.5px] border-ink bg-ink p-6 text-white sm:p-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <p>
                <span className="text-[44px] leading-none font-extrabold tracking-tight">{doneCount}</span>
                <span className="text-xl font-bold text-white/60"> / {items.length}</span>
                <span className="mt-1 block font-medium text-white/80">
                  {doneCount === items.length ? 'All revised. Nice work!' : 'revised'}
                </span>
              </p>
              {doneCount > 0 && (
                <button
                  type="button"
                  onClick={clearDone}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-white px-5 text-[15px] font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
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
              className="mt-5 h-3 overflow-hidden rounded-full bg-white/15"
            >
              <div className="h-full rounded-full bg-emerald motion-safe:transition-all" style={{ width: `${percent}%` }} />
            </div>
          </section>

          {subjects.map((subject, index) => {
            const tone = subjectTone(subject);
            return (
              <section key={subject} className="mt-8" aria-labelledby={`revise-subject-${index}`}>
                <h2 id={`revise-subject-${index}`}>
                  <span
                    className={`inline-flex rounded-full border-[1.5px] border-ink px-3 py-1 text-sm font-bold ${tone.bg} ${tone.text}`}
                  >
                    {subject}
                  </span>
                </h2>
                <ul className="mt-3 divide-y-[1.5px] divide-ink overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white">
                  {bySubject.get(subject)!.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 p-2 pr-3">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl p-2 hover:bg-mist has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ink">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => toggleDone(item.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink ${
                            item.done ? 'bg-emerald text-emerald-ink' : 'bg-white'
                          }`}
                        >
                          {item.done && <CheckIcon className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0">
                          <span className={`block truncate font-bold ${item.done ? 'text-muted line-through' : ''}`}>
                            {item.title}
                          </span>
                          <span className="text-sm text-muted">{item.courseCode}</span>
                        </span>
                      </label>
                      <Link
                        to={`/files/${item.id}`}
                        aria-label={`Open ${item.title}`}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-mist ${ui.focus}`}
                      >
                        <ArrowRightIcon />
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label={`Remove ${item.title} from Revise`}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-pink hover:text-pink-ink ${ui.focus}`}
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
