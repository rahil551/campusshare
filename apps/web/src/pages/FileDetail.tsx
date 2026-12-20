import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteFile, getFile, setAccess } from '../api/files';
import { getRevisionPack } from '../api/ai';
import { getMe } from '../api/me';
import VisibilityChip from '../components/VisibilityChip';
import OfficialBadge from '../components/OfficialBadge';
import AudiencePicker from '../components/AudiencePicker';
import ReviseButton from '../components/ReviseButton';
import LoadError from '../components/LoadError';
import {
  AlertIcon,
  ArrowLeftIcon,
  CalendarIcon,
  ChevronDownIcon,
  DownloadIcon,
  FileIcon,
  FireIcon,
  LinkIcon,
  LockIcon,
  MoreIcon,
  SparkleIcon,
  UploadIcon,
  UserIcon,
} from '../components/icons';
import NotFound from './NotFound';
import { formatDate, formatSize } from '../format';
import { accessChipLabel, describeAccess } from '../audience';
import { useCollegeName } from '../college';
import { useDownload } from '../download';
import { docTypeLabel, fileKind, subjectTone } from '../styles';
import { ui } from '../ui';
import type { Access, CrunchItem } from '../types';
import { useToast } from '../toast';

export default function FileDetail() {
  const { id = '' } = useParams();
  const fileQuery = useQuery({ queryKey: ['files', 'detail', id], queryFn: () => getFile(id) });
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe });

  if (fileQuery.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading file">
        <div className={`h-6 w-28 ${ui.skeleton}`} />
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="h-[30rem] rounded-[28px] bg-mist motion-safe:animate-pulse" />
          <div className="h-64 rounded-[28px] bg-mist motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }
  if (fileQuery.isError) return <LoadError onRetry={() => fileQuery.refetch()} />;
  const file = fileQuery.data;
  if (!file) return <NotFound />;

  const isOwner = meQuery.data?.id === file.ownerId;
  const ready = file.status === 'READY';

  return (
    <div>
      <Link to="/library" className={`inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-sm font-bold text-muted hover:text-ink ${ui.focus}`}>
        <ArrowLeftIcon className="h-4 w-4" />
        Library
      </Link>

      <div className="mt-2 grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <FileCardLarge file={file} ready={ready} />
        <div className="space-y-5">
          {ready && <AiReviseCard file={file} />}
          {isOwner && <OwnerSettings file={file} />}
          <StorageNote />
        </div>
      </div>
    </div>
  );
}

function FileCardLarge({ file, ready }: { file: CrunchItem; ready: boolean }) {
  const tone = subjectTone(file.subject);
  const download = useDownload(file.id);
  const rest = [String(file.year), file.docType === 'OTHER' ? null : docTypeLabel(file.docType)].filter(Boolean).join(' · ');

  return (
    <article className="overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-white">
      <header className={`border-b-[1.5px] border-ink p-6 sm:p-8 ${tone.bg} ${tone.text}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone.pillBg} ${tone.pillText}`}>{file.subject}</span>
            {file.official && <OfficialBadge onColour />}
          </span>
          <VisibilityChip access={file} />
        </div>
        <p className="mt-6 text-[13px] font-extrabold tracking-wider uppercase opacity-90">
          <Link
            to={`/courses/${file.courseCode}`}
            aria-label={`Course page for ${file.courseCode}`}
            className={`rounded underline decoration-[1.5px] underline-offset-4 hover:decoration-2 ${ui.focus}`}
          >
            {file.courseCode}
          </Link>{' '}
          · {rest}
        </p>
        <h1 className="mt-1.5 text-[30px] leading-[1.06] font-extrabold tracking-tight wrap-anywhere sm:text-[40px]">
          {file.title}
        </h1>
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-bold">
          <li className="flex items-center gap-1.5">
            <UserIcon className="h-4 w-4" />
            {file.ownerName}
          </li>
          <li className="flex items-center gap-1.5">
            <CalendarIcon className="h-4 w-4" />
            <time dateTime={file.createdAt}>{formatDate(file.createdAt)}</time>
          </li>
          <li className="flex items-center gap-1.5">
            <FileIcon className="h-4 w-4" />
            {fileKind(file)} · {formatSize(file.sizeBytes)}
          </li>
          {file.downloads > 0 && (
            <li className="flex items-center gap-1.5 text-pink-ink tabular-nums">
              <FireIcon className="h-4 w-4" />
              {file.downloads} {file.downloads === 1 ? 'download' : 'downloads'} this week
            </li>
          )}
        </ul>
      </header>

      <div className="p-6 sm:p-8">
        {ready ? (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => download.mutate()} disabled={download.isPending} className={ui.primary}>
              <DownloadIcon className="h-5 w-5" />
              Download
            </button>
            <ReviseButton file={file} />
            <div className="ml-auto">
              <MoreMenu />
            </div>
          </div>
        ) : (
          <p className="rounded-[20px] bg-mist p-4 text-sm font-medium">
            Still uploading. It appears in the Library, and can be downloaded, once it's ready.
          </p>
        )}

        <div className="mt-6 flex min-h-64 flex-col items-center justify-center rounded-[20px] border-[1.5px] border-dashed border-ink/40 bg-mist/50 p-6 text-center">
          <FileIcon className="h-12 w-12 text-muted" />
          <p className="mt-3 font-bold">Preview isn't available yet</p>
          <p className="mt-1 text-sm break-all text-muted">
            {file.originalName} · {formatSize(file.sizeBytes)}
          </p>
        </div>
      </div>
    </article>
  );
}

// "More": copy the page's link, and share it where the device can.
function MoreMenu() {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canShare = typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;
    wrapRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const copy = async () => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link copied. Only people who can see this file can open it.');
    } catch {
      toast("Couldn't copy the link. Copy it from the address bar.", 'error');
    }
  };

  const share = async () => {
    setOpen(false);
    try {
      await navigator.share({ title: document.title, url: window.location.href });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  };

  const item = `flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-bold hover:bg-mist focus-visible:bg-mist focus-visible:outline-none`;

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={ui.outline}
      >
        <MoreIcon className="h-5 w-5" />
        More
      </button>
      {open && (
        <div role="menu" aria-label="More" className="absolute right-0 z-20 mt-2 w-52 rounded-[20px] border-[1.5px] border-ink bg-white p-1.5 shadow-lift">
          <button type="button" role="menuitem" onClick={copy} className={item}>
            <LinkIcon className="h-5 w-5" />
            Copy link
          </button>
          {canShare && (
            <button type="button" role="menuitem" onClick={share} className={item}>
              <UploadIcon className="h-5 w-5" />
              Share…
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Summary, key points and practice questions. Sample text until real AI is connected,
// and the card says so plainly.
function AiReviseCard({ file }: { file: CrunchItem }) {
  const pack = useMutation({ mutationFn: () => getRevisionPack(file) });
  const result = pack.data;

  return (
    <section aria-labelledby="ai-title" className="rounded-[28px] border-[1.5px] border-ink bg-ink p-6 text-white">
      <p className="flex items-center gap-1.5 text-[13px] font-extrabold tracking-wider text-emerald">
        <SparkleIcon className="h-4 w-4" />
        AI REVISE
      </p>
      <h2 id="ai-title" className="mt-2 text-2xl leading-tight font-extrabold tracking-tight">
        Summary, key points and 5 practice questions
      </h2>

      {!result ? (
        <>
          <p className="mt-2 text-sm text-white/75">Made for this file's subject, to revise from in a few minutes.</p>
          <button
            type="button"
            onClick={() => pack.mutate()}
            disabled={pack.isPending}
            className={`mt-5 ${ui.button} bg-emerald text-emerald-ink hover:bg-[#00965f] focus-visible:outline-white`}
          >
            <SparkleIcon className="h-5 w-5" />
            {pack.isPending ? 'Making it…' : 'Revise with AI'}
          </button>
          {pack.isError && (
            <p role="alert" className="mt-3 text-sm font-bold text-pink">
              Couldn't make it. Try again.
            </p>
          )}
        </>
      ) : (
        <div className="mt-4 space-y-5" aria-live="polite">
          {result.sample && (
            <p className="rounded-2xl bg-white/10 p-3 text-sm">
              <span className="font-extrabold">Sample preview.</span> AI isn't connected yet, so this is sample text for{' '}
              {file.subject}, not made from this file.
            </p>
          )}
          <div>
            <h3 className="text-sm font-extrabold tracking-wider text-emerald">SUMMARY</h3>
            <p className="mt-1.5 leading-relaxed">{result.summary}</p>
          </div>
          <div>
            <h3 className="text-sm font-extrabold tracking-wider text-emerald">KEY POINTS</h3>
            <ul className="mt-1.5 space-y-1.5">
              {result.keyPoints.map((k) => (
                <li key={k} className="flex gap-2 leading-snug">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                  {k}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-extrabold tracking-wider text-emerald">PRACTICE QUESTIONS</h3>
            <ol className="mt-1.5 space-y-2">
              {result.questions.map((q, i) => (
                <li key={q} className="flex gap-2.5 leading-snug">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-extrabold tabular-nums">
                    {i + 1}
                  </span>
                  {q}
                </li>
              ))}
            </ol>
          </div>
          <button
            type="button"
            onClick={() => pack.reset()}
            className={`${ui.button} border-[1.5px] border-white text-white hover:bg-white/10 focus-visible:outline-white`}
          >
            Hide
          </button>
        </div>
      )}
    </section>
  );
}

// Who can see it, status and delete: only the person who uploaded the file sees this box.
function OwnerSettings({ file }: { file: CrunchItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const collegeName = useCollegeName();
  // The owner's unsaved choice of who can see it; null when the picker is closed.
  const [draftAccess, setDraftAccess] = useState<Access | null>(null);
  const [confirming, setConfirming] = useState(false);

  const changeAccess = useMutation({
    mutationFn: (access: Access) => setAccess(file.id, access),
    onSuccess: (f) => {
      setDraftAccess(null);
      toast(`Saved. Visible to: ${describeAccess(f, collegeName)}.`);
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteFile(file.id),
    onSuccess: () => {
      toast(`Deleted “${file.title}”.`);
      queryClient.removeQueries({ queryKey: ['files', 'detail', file.id] });
      navigate('/mine');
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const row = 'flex min-h-14 flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-mist py-2';

  return (
    <section aria-labelledby="owner-title" className={`p-6 ${ui.card}`}>
      <h2 id="owner-title" className="text-lg font-extrabold">
        Owner settings
      </h2>
      <p className="flex items-center gap-1.5 text-[13px] text-muted">
        <LockIcon className="h-3.5 w-3.5" />
        Only you see this box.
      </p>

      <div className={`mt-4 ${row}`}>
        <span className="font-medium">Who can see it</span>
        <button
          type="button"
          aria-expanded={draftAccess !== null}
          aria-controls={draftAccess ? 'access-editor' : undefined}
          onClick={() => setDraftAccess(draftAccess ? null : { visibility: file.visibility, audience: { ...file.audience } })}
          className={`inline-flex min-h-11 items-center gap-1 rounded-full border-[1.5px] border-ink px-3.5 text-sm font-bold hover:bg-mist ${ui.focus}`}
        >
          {accessChipLabel(file)}
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${draftAccess ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {draftAccess && (
        <form
          id="access-editor"
          onSubmit={(e) => {
            e.preventDefault();
            changeAccess.mutate(draftAccess);
          }}
          className="mb-3 rounded-[20px] border-[1.5px] border-ink bg-mist/60 p-4"
        >
          <fieldset disabled={changeAccess.isPending} className="space-y-4">
            <AudiencePicker value={draftAccess} onChange={setDraftAccess} />
            <div className="flex flex-wrap gap-2">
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

      <div className={row}>
        <span className="font-medium">Status</span>
        <span
          className={`rounded-full border-[1.5px] px-2.5 py-0.5 text-xs font-bold ${
            file.status === 'READY' ? 'border-emerald-ink bg-mint text-emerald-ink' : 'border-ink bg-white text-ink'
          }`}
        >
          {file.status === 'READY' ? 'Ready' : 'Still uploading'}
        </span>
      </div>

      <div className={row}>
        <span className="font-medium text-pink-ink">Delete this file</span>
        {!confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] border-pink-ink px-4 text-sm font-bold text-pink-ink hover:bg-pink ${ui.focus}`}
          >
            Delete
          </button>
        )}
      </div>
      {confirming && (
        <div
          role="alertdialog"
          aria-labelledby="delete-title"
          aria-describedby="delete-desc"
          className="rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-4 text-pink-ink"
        >
          <p id="delete-title" className="font-extrabold">
            Delete “{file.title}”?
          </p>
          <p id="delete-desc" className="mt-1 text-sm">
            This can't be undone. Anyone who opens its link will see “Not found”.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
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

      {(changeAccess.isError || remove.isError) && (
        <p role="alert" className={`mt-3 flex items-center gap-2 ${ui.error}`}>
          <AlertIcon className="h-4 w-4" />
          That didn't work. Try again.
        </p>
      )}
    </section>
  );
}

// Where files live. The file service keeps them in private S3 storage and hands out
// download links that expire after 5 minutes (DOWNLOAD_URL_TTL_SECONDS = 300 in file-svc).
function StorageNote() {
  return (
    <section className={`flex items-center gap-3.5 p-5 ${ui.card}`}>
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink bg-mist text-xs font-extrabold">
        S3
      </span>
      <div className="leading-tight">
        <p className="font-bold">Stored privately in S3 storage</p>
        <p className="mt-0.5 text-[13px] text-muted">Downloads use a link that expires in 5 minutes.</p>
      </div>
    </section>
  );
}
