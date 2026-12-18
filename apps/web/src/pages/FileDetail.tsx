import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteFile, getDownloadUrl, getFile, setAccess } from '../api/files';
import { getMe } from '../api/me';
import VisibilityChip from '../components/VisibilityChip';
import AudiencePicker from '../components/AudiencePicker';
import ReviseButton from '../components/ReviseButton';
import LoadError from '../components/LoadError';
import NotFound from './NotFound';
import { formatDate, formatSize } from '../format';
import { describeAccess } from '../audience';
import { COLLEGE_NAME } from '../constants';
import type { Access } from '../types';
import { useToast } from '../toast';

const primary =
  'rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60';
const secondary =
  'rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-60';
const dangerOutline =
  'rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50';

export default function FileDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const toast = useToast();
  // The owner's unsaved choice in "Change who can see it"; null when the panel is closed.
  const [draftAccess, setDraftAccess] = useState<Access | null>(null);

  const fileQuery = useQuery({ queryKey: ['files', 'detail', id], queryFn: () => getFile(id) });
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe });

  const changeAccess = useMutation({
    mutationFn: (access: Access) => setAccess(id, access),
    onSuccess: (f) => {
      setDraftAccess(null);
      toast(`Saved. Visible to: ${describeAccess(f, COLLEGE_NAME)}.`);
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
      <div
        className="h-56 max-w-2xl rounded-lg bg-gray-200 motion-safe:animate-pulse"
        aria-busy="true"
        aria-label="Loading file"
      />
    );
  }
  if (fileQuery.isError) return <LoadError onRetry={() => fileQuery.refetch()} />;

  const file = fileQuery.data;
  if (!file) return <NotFound />;

  const isOwner = meQuery.data?.id === file.ownerId;
  const details = [
    { label: 'Subject', value: file.subject },
    { label: 'Uploaded by', value: file.ownerName },
    { label: 'File', value: file.originalName },
    { label: 'Size', value: formatSize(file.sizeBytes) },
    { label: 'Uploaded', value: formatDate(file.createdAt) },
    { label: 'Status', value: file.status === 'READY' ? 'Ready' : 'Still uploading' },
    { label: 'Visible to', value: describeAccess(file, COLLEGE_NAME) },
  ];

  return (
    <div className="max-w-2xl">
      <Link to={isOwner ? '/mine' : '/'} className="text-sm text-blue-700 hover:underline">
        ← Back to {isOwner ? 'My files' : 'Library'}
      </Link>

      <div className="mt-3 rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {file.courseCode} · {file.year}
            </p>
            <h1 className="mt-1 text-2xl font-semibold">{file.title}</h1>
          </div>
          <VisibilityChip access={file} />
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="text-gray-600">{d.label}</dt>
              <dd className="font-medium break-words">{d.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => download.mutate()}
            disabled={file.status !== 'READY' || download.isPending}
            className={primary}
          >
            Download
          </button>
          {file.status === 'READY' && <ReviseButton file={file} />}
          {isOwner && (
            <>
              {!draftAccess && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftAccess({ visibility: file.visibility, audience: { ...file.audience } });
                  }}
                  className={secondary}
                >
                  Change who can see it
                </button>
              )}
              {!confirming && (
                <button type="button" onClick={() => setConfirming(true)} className={dangerOutline}>
                  Delete
                </button>
              )}
            </>
          )}
        </div>

        {isOwner && draftAccess && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              changeAccess.mutate(draftAccess);
            }}
            className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4"
          >
            <fieldset disabled={changeAccess.isPending} className="space-y-4">
              <AudiencePicker value={draftAccess} onChange={setDraftAccess} />
              <div className="flex flex-wrap gap-3">
                <button type="submit" className={primary}>
                  {changeAccess.isPending ? 'Saving…' : 'Save'}
                </button>
                <button type="button" onClick={() => setDraftAccess(null)} className={secondary}>
                  Cancel
                </button>
              </div>
            </fieldset>
          </form>
        )}

        {(changeAccess.isError || remove.isError) && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            That didn't work. Try again.
          </p>
        )}

        {isOwner && confirming && (
          <div
            role="alertdialog"
            aria-labelledby="delete-title"
            aria-describedby="delete-desc"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <p id="delete-title" className="font-medium text-red-900">
              Delete “{file.title}”?
            </p>
            <p id="delete-desc" className="mt-1 text-sm text-red-900">
              This can't be undone. Anyone who opens its link will see “Not found”.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
              >
                {remove.isPending ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className={secondary}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
