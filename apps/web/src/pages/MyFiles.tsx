import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { listMyFiles } from '../api/files';
import VisibilityChip from '../components/VisibilityChip';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { ArrowRightIcon, FileIcon, PlusIcon, UploadIcon } from '../components/icons';
import { formatDate, formatSize } from '../format';
import { fileKind, subjectTone } from '../styles';
import { ui } from '../ui';

export default function MyFiles() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['files', 'mine'],
    queryFn: listMyFiles,
  });
  const files = data ?? [];

  return (
    <div>
      <PageHeader
        title="My files"
        description="Everything you've uploaded. Private files are only visible to you."
        action={
          <Link to="/upload" className={ui.primary}>
            <PlusIcon className="h-5 w-5" />
            Upload a file
          </Link>
        }
      />

      <div className="mt-8">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading your files">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={`h-20 ${ui.skeleton}`} />
            ))}
          </div>
        ) : isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : files.length === 0 ? (
          <EmptyState
            icon={<FileIcon className="h-6 w-6" />}
            title="You haven't uploaded anything yet"
            action={
              <Link to="/upload" className={ui.primary}>
                <UploadIcon className="h-5 w-5" />
                Upload your first file
              </Link>
            }
          >
            Share notes or a past paper. You decide who can see it.
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm font-bold tabular-nums">
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </p>
            <ul className="divide-y-[1.5px] divide-ink overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white">
              {files.map((f) => {
                const tone = subjectTone(f.subject);
                return (
                  <li key={f.id}>
                    <Link
                      to={`/files/${f.id}`}
                      className={`group flex flex-wrap items-center gap-x-4 gap-y-2 p-4 transition-colors hover:bg-mist/70 sm:flex-nowrap focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[1.5px] border-ink text-[11px] font-extrabold tracking-wider ${tone.bg} ${tone.text}`}
                      >
                        {fileKind(f)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-extrabold">{f.title}</span>
                        <span className="block text-sm text-muted">
                          {f.courseCode} · {f.subject} · {formatSize(f.sizeBytes)} · {formatDate(f.createdAt)}
                        </span>
                      </span>
                      <span className="flex items-center gap-3 pl-16 sm:pl-0">
                        {f.status === 'PENDING' && (
                          <span className="rounded-full border-[1.5px] border-ink bg-mist px-2.5 py-0.5 text-xs font-bold">
                            Uploading…
                          </span>
                        )}
                        <VisibilityChip access={f} />
                        <ArrowRightIcon className="hidden h-5 w-5 transition-transform group-hover:translate-x-0.5 sm:block" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
