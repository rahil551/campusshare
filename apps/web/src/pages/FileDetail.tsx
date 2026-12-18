import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteFile, getDownloadUrl, getFile, setVisibility } from '../api/files';
import { getMe } from '../api/me';
import VisibilityChip from '../components/VisibilityChip';
import LoadError from '../components/LoadError';
import NotFound from './NotFound';
import { formatDate, formatSize } from '../format';
import type { FileItem } from '../types';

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
  const [notice, setNotice] = useState('');

  const fileQuery = useQuery({ queryKey: ['files', 'detail', id], queryFn: () => getFile(id) });
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe });

  const changeVisibility = useMutation({
    mutationFn: (v: FileItem['visibility']) => setVisibility(id, v),
    onSuccess: (f) => {
      setNotice(
        f.visibility === 'PUBLIC'
          ? 'Now public: every student at your college can find it.'
          : 'Now private: only you can see it.',
      );
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteFile(id),
    onSuccess: () => {
      navigate('/mine');
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const download = useMutation({
    mutationFn: () => getDownloadUrl(id),
    onSuccess: (url) => {
      if (url) window.open(url, '_blank', 'noopener');
      else setNotice('Downloads start working once the backend is connected.');
    },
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
  const isPublic = file.visibility === 'PUBLIC';
  const details = [
    { label: 'Subject', value: file.subject },
    { label: 'Uploaded by', value: file.ownerName },
    { label: 'File', value: file.originalName },
    { label: 'Size', value: formatSize(file.sizeBytes) },
    { label: 'Uploaded', value: formatDate(file.createdAt) },
    { label: 'Status', value: file.status === 'READY' ? 'Ready' : 'Still uploading' },
  ];

  return (
    <div className="max-w-2xl">
      <Link to={isOwner ? '/mine' : '/'} className="text-sm text-blue-700 hover:underline">
        â† Back to {isOwner ? 'My files' : 'Library'}
      </Link>

      <div className="mt-3 rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {file.courseCode} Â· {file.year}
            </p>
            <h1 className="mt-1 text-2xl font-semibold">{file.title}</h1>
          </div>
          <VisibilityChip visibility={file.visibility} />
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
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => changeVisibility.mutate(isPublic ? 'PRIVATE' : 'PUBLIC')}
                disabled={changeVisibility.isPending}
                className={secondary}
              >
                {isPublic ? 'Make private' : 'Make public'}
              </button>
              {!confirming && (
                <button type="button" onClick={() => setConfirming(true)} className={dangerOutline}>
                  Delete
                </button>
              )}
            </>
          )}
        </div>

        {notice && (
          <p role="status" className="mt-4 text-sm text-gray-700">
            {notice}
          </p>
        )}
        {(changeVisibility.isError || remove.isError) && (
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
              Delete â€œ{file.title}â€?
            </p>
            <p id="delete-desc" className="mt-1 text-sm text-red-900">
              This can't be undone. Anyone who opens its link will see â€œNot foundâ€.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
              >
                {remove.isPending ? 'Deletingâ€¦' : 'Yes, delete'}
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
