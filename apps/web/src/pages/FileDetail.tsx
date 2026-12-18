import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteFile, getDownloadUrl, getFile, setAccess } from '../api/files';
import { getMe } from '../api/me';
import VisibilityChip from '../components/VisibilityChip';
import AudiencePicker from '../components/AudiencePicker';
import ReviseButton from '../components/ReviseButton';
import LoadError from '../components/LoadError';
import Avatar from '../components/Avatar';
import { AlertIcon, ArrowLeftIcon, DownloadIcon, EyeIcon, TrashIcon } from '../components/icons';
import NotFound from './NotFound';
import { formatDate, formatSize } from '../format';
import { describeAccess } from '../audience';
import { useCollegeName } from '../college';
import { fileKind, subjectTone } from '../styles';
import { ui } from '../ui';
import type { Access } from '../types';
import { useToast } from '../toast';

export default function FileDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const toast = useToast();
  const collegeName = useCollegeName();
  // The owner's unsaved choice in "Change who can see it"; null when the panel is closed.
  const [draftAccess, setDraftAccess] = useState<Access | null>(null);

  const fileQuery = useQuery({ queryKey: ['files', 'detail', id], queryFn: () => getFile(id) });
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe });

  const changeAccess = useMutation({
    mutationFn: (access: Access) => setAccess(id, access),
    onSuccess: (f) => {
      setDraftAccess(null);
      toast(`Saved. Visible to: ${describeAccess(f, collegeName)}.`);
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteFile(id),
    onSuccess: () => {
      toast(`Deleted “${fileQuery.data?.title ?? 'file'}”.`);
      queryClient.removeQueries({ queryKey: ['files', 'detail', id] });
      navigate('/mine');
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const download = useMutation({
    mutationFn: () => getDownloadUrl(id),
    onSuccess: (url) => {
      if (url) window.open(url, '_blank', 'noopener');
      else toast('Downloads start working once the backend is connected.', 'info');
      // The download counts towards Exam Crunch.
      return queryClient.invalidateQueries({ queryKey: ['files', 'crunch'] });
    },
    onError: () => toast("Couldn't start the download. Try again.", 'error'),
  });

  if (fileQuery.isPending) {
    return (
      <div className="mx-auto max-w-3xl" aria-busy="true" aria-label="Loading file">
        <div className={`h-6 w-40 ${ui.skeleton}`} />
        <div className="mt-4 h-96 rounded-[28px] bg-mist motion-safe:animate-pulse" />
      </div>
    );
  }
  if (fileQuery.isError) return <LoadError onRetry={() => fileQuery.refetch()} />;

  const file = fileQuery.data;
  if (!file) return <NotFound />;

  const isOwner = meQuery.data?.id === file.ownerId;
  const tone = subjectTone(file.subject);
  const details = [
    { label: 'File', value: file.originalName },
    { label: 'Size', value: formatSize(file.sizeBytes) },
    { label: 'Status', value: file.status === 'READY' ? 'Ready' : 'Still uploading' },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to={isOwner ? '/mine' : '/'}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full pr-3 text-sm font-bold hover:underline ${ui.focus}`}
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Back to {isOwner ? 'My files' : 'Library'}
      </Link>

      <article className="mt-2 overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-white">
        <header className={`border-b-[1.5px] border-ink p-6 sm:p-8 ${tone.bg} ${tone.text}`}>
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>
              {file.subject}
            </span>
            <span className="text-xs font-extrabold tracking-wider">{fileKind(file)}</span>
          </div>
          <p className="mt-8 text-sm font-bold opacity-80">
            {file.courseCode} · {file.year}
          </p>
          <h1 className="mt-1 text-[30px] leading-[1.06] font-extrabold tracking-tight break-words sm:text-[38px]">
            {file.title}
          </h1>
          <div className="mt-5">
            <VisibilityChip access={file} />
          </div>
        </header>

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <Avatar name={file.ownerName} />
            <p className="leading-tight">
              <span className="block font-extrabold">{file.ownerName}</span>
              <span className="text-sm text-muted">Uploaded {formatDate(file.createdAt)}</span>
            </p>
          </div>

          <dl className="mt-6 grid gap-4 rounded-[20px] bg-mist p-4 text-sm sm:grid-cols-3">
            {details.map((d) => (
              <div key={d.label} className="min-w-0">
                <dt className="text-muted">{d.label}</dt>
                <dd className="font-bold break-words">{d.value}</dd>
              </div>
            ))}
            <div className="sm:col-span-3">
              <dt className="text-muted">Visible to</dt>
              <dd className="font-bold">{describeAccess(file, collegeName)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => download.mutate()}
              disabled={file.status !== 'READY' || download.isPending}
              className={ui.primary}
            >
              <DownloadIcon className="h-5 w-5" />
              Download
            </button>
            {file.status === 'READY' && <ReviseButton file={file} />}
            {isOwner && !draftAccess && (
              <button
                type="button"
                onClick={() => setDraftAccess({ visibility: file.visibility, audience: { ...file.audience } })}
                className={ui.outline}
              >
                <EyeIcon className="h-5 w-5" />
                Change who can see it
              </button>
            )}
            {isOwner && !confirming && (
              <button type="button" onClick={() => setConfirming(true)} className={ui.danger}>
                <TrashIcon className="h-5 w-5" />
                Delete
              </button>
            )}
          </div>

          {isOwner && draftAccess && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                changeAccess.mutate(draftAccess);
              }}
              className="mt-6 rounded-[20px] border-[1.5px] border-ink bg-mist/60 p-5"
            >
              <fieldset disabled={changeAccess.isPending} className="space-y-5">
                <AudiencePicker value={draftAccess} onChange={setDraftAccess} />
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className={ui.primary}>
                    {changeAccess.isPending ? 'Saving…' : 'Save'}
                  </button>
                  <button type="button" onClick={() => setDraftAccess(null)} className={ui.outline}>
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
          )}

          {(changeAccess.isError || remove.isError) && (
            <p role="alert" className={`mt-4 flex items-center gap-2 ${ui.error}`}>
              <AlertIcon className="h-4 w-4" />
              That didn't work. Try again.
            </p>
          )}

          {isOwner && confirming && (
            <div
              role="alertdialog"
              aria-labelledby="delete-title"
              aria-describedby="delete-desc"
              className="mt-6 rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-5 text-pink-ink"
            >
              <p id="delete-title" className="text-lg font-extrabold">
                Delete “{file.title}”?
              </p>
              <p id="delete-desc" className="mt-1 text-sm">
                This can't be undone. Anyone who opens its link will see “Not found”.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => remove.mutate()}
                  disabled={remove.isPending}
                  className={`${ui.button} bg-pink-ink text-white hover:bg-[#470c1e]`}
                >
                  {remove.isPending ? 'Deleting…' : 'Yes, delete'}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className={ui.outline}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
