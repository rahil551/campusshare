import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { BODY_MAX, DiscussionError } from '../../api/discussions';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { ArrowLeftIcon, ClockIcon, MapPinIcon, MessageIcon, PencilIcon, TrashIcon, UsersIcon } from '../../components/icons';
import { formatWhen } from '../../format';
import { useToast } from '../../toast';
import { ui } from '../../ui';
import type { Reply, Thread } from '../../types';
import { useCreateReply, useDeleteReply, useDeleteThread, useThread, useUpdateReply } from './api';
import AuthorLine from './AuthorLine';
import JoinButton from './JoinButton';
import { chipBase, KIND } from './labels';

function errorText(error: unknown, fallback: string): string {
  return error instanceof DiscussionError ? error.message : fallback;
}

const smallButton = `inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors ${ui.focus}`;

// "Delete" that asks once before doing it.
function DeleteButton({ what, busy, onConfirm }: { what: string; busy: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${smallButton} text-pink-ink hover:bg-pink`}>
        <TrashIcon className="h-4 w-4" />
        Delete
      </button>
    );
  }
  return (
    <span role="group" aria-label={`Delete this ${what}?`} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold">Delete this {what}?</span>
      <button type="button" onClick={onConfirm} disabled={busy} className={`${smallButton} border-[1.5px] border-pink-ink bg-pink text-pink-ink`}>
        {busy ? 'Deleting…' : 'Delete'}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={`${smallButton} border-[1.5px] border-ink hover:bg-mist`}>
        Cancel
      </button>
    </span>
  );
}

export default function ThreadPage() {
  const { id = '' } = useParams();
  const thread = useThread(id);

  if (thread.isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-busy="true" aria-label="Loading discussion">
        <div className={`h-64 ${ui.skeleton}`} />
        <div className={`h-32 ${ui.skeleton}`} />
      </div>
    );
  }
  if (thread.isError) {
    return (
      <div className="mx-auto max-w-3xl">
        <LoadError message="Couldn't load this discussion." onRetry={() => thread.refetch()} />
      </div>
    );
  }
  if (!thread.data) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={<MessageIcon className="h-6 w-6" />}
          title="This discussion isn't here"
          action={
            <Link to="/discuss" className={ui.primary}>
              Back to discussions
            </Link>
          }
        >
          It may have been deleted.
        </EmptyState>
      </div>
    );
  }
  return <ThreadView thread={thread.data} />;
}

function ThreadView({ thread: t }: { thread: Thread }) {
  const navigate = useNavigate();
  const toast = useToast();
  const removeThread = useDeleteThread();

  const onDeleteThread = () =>
    removeThread.mutate(t.id, {
      onSuccess: () => {
        toast('Deleted.');
        navigate('/discuss');
      },
      onError: (e) => toast(errorText(e, "Couldn't delete it. Try again."), 'error'),
    });

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/discuss" className={`inline-flex min-h-11 items-center gap-2 text-sm ${ui.link}`}>
        <ArrowLeftIcon className="h-4 w-4" />
        All discussions
      </Link>

      <article className={`mt-3 p-5 sm:p-7 ${ui.card}`} aria-labelledby="thread-title">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`${chipBase} ${KIND[t.kind].chip}`}>{KIND[t.kind].label}</span>
          {t.courseCode && (
            <Link
              to={`/courses/${t.courseCode}`}
              aria-label={`Course page for ${t.courseCode}`}
              className={`${chipBase} border-ink bg-white tabular-nums hover:bg-mist ${ui.focus}`}
            >
              {t.courseCode}
            </Link>
          )}
        </div>
        <h1 id="thread-title" className="mt-4 text-[26px] leading-[1.12] font-extrabold tracking-tight text-pretty wrap-anywhere sm:text-[30px]">
          {t.title}
        </h1>
        <div className="mt-4">
          <AuthorLine author={t.author} at={t.createdAt} />
        </div>
        {t.session && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-[1.5px] border-emerald-ink bg-mint p-4 text-emerald-ink">
            <ul className="space-y-1 font-bold">
              <li className="flex items-center gap-2">
                <ClockIcon className="h-5 w-5" />
                <time dateTime={t.session.startsAt}>{formatWhen(t.session.startsAt)}</time>
              </li>
              <li className="flex items-center gap-2">
                <MapPinIcon className="h-5 w-5 shrink-0" />
                <span className="wrap-anywhere">{t.session.place}</span>
              </li>
              <li className="flex items-center gap-2 tabular-nums">
                <UsersIcon className="h-5 w-5" />
                {t.session.going} going
              </li>
            </ul>
            {t.canJoin ? (
              <JoinButton threadId={t.id} title={t.title} session={t.session} />
            ) : (
              <p className="text-sm font-bold">This session has started or ended.</p>
            )}
          </div>
        )}
        {t.body && <p className="mt-5 text-[17px] leading-relaxed whitespace-pre-wrap wrap-anywhere">{t.body}</p>}

        {t.canDelete && (
          <div className="mt-6 flex justify-end border-t-[1.5px] border-mist pt-4">
            <DeleteButton what="post" busy={removeThread.isPending} onConfirm={onDeleteThread} />
          </div>
        )}
      </article>

      <section className="mt-8" aria-labelledby="replies-title">
        <h2 id="replies-title" className="text-lg font-extrabold">
          {t.replies.length === 0 ? 'No replies yet' : `${t.replies.length} ${t.replies.length === 1 ? 'reply' : 'replies'}`}
        </h2>
        {t.replies.length > 0 && <ReplyList threadId={t.id} replies={t.replies} />}
      </section>

      <ReplyForm threadId={t.id} />
    </div>
  );
}

// Only the latest replies show at first, so a long thread doesn't bury the reply box.
const SHOWN_AT_FIRST = 5;

function ReplyList({ threadId, replies }: { threadId: string; replies: Reply[] }) {
  const [showAll, setShowAll] = useState(false);
  const hidden = showAll ? 0 : Math.max(0, replies.length - SHOWN_AT_FIRST);
  const shown = replies.slice(hidden);

  return (
    <div className="mt-3 overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white">
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className={`flex min-h-11 w-full items-center justify-center border-b-[1.5px] border-mist bg-mist/50 text-sm font-bold hover:bg-mist ${ui.focus} focus-visible:-outline-offset-2`}
        >
          Show {hidden} earlier {hidden === 1 ? 'reply' : 'replies'}
        </button>
      )}
      <ul className="divide-y-[1.5px] divide-mist">
        {shown.map((r) => (
          <li key={r.id}>
            <ReplyItem threadId={threadId} reply={r} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const iconButton = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-mist hover:text-ink ${ui.focus}`;

// One reply: author, text, and small Edit (the author) and Delete (the author or a teacher) buttons.
function ReplyItem({ threadId, reply: r }: { threadId: string; reply: Reply }) {
  const toast = useToast();
  const update = useUpdateReply();
  const remove = useDeleteReply();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(r.body);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // After closing the editor, put focus back on the Edit button.
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const startEdit = () => {
    setDraft(r.body);
    setError('');
    setConfirming(false);
    setEditing(true);
  };

  const save = (e?: FormEvent) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body) {
      setError('A reply needs some text. To remove it, delete it.');
      return;
    }
    if (body === r.body) {
      setEditing(false);
      return;
    }
    update.mutate(
      { threadId, replyId: r.id, body },
      {
        onSuccess: () => {
          setEditing(false);
          toast('Reply updated.');
        },
        onError: (err) => setError(errorText(err, "Couldn't save your changes. Try again.")),
      },
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setEditing(false);
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      save();
    }
  };

  const onDelete = () =>
    remove.mutate(
      { threadId, replyId: r.id },
      {
        onSuccess: () => toast('Reply deleted.'),
        onError: (err) => {
          setConfirming(false);
          toast(errorText(err, "Couldn't delete it. Try again."), 'error');
        },
      },
    );

  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <AuthorLine author={r.author} at={r.createdAt} editedAt={r.editedAt} small />
        {!editing && !confirming && (r.canEdit || r.canDelete) && (
          <div className="-mr-2 flex">
            {r.canEdit && (
              <button ref={editButton} type="button" onClick={startEdit} aria-label="Edit reply" title="Edit" className={iconButton}>
                <PencilIcon className="h-4 w-4" />
              </button>
            )}
            {r.canDelete && (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                aria-label="Delete reply"
                title="Delete"
                className={`${iconButton} hover:bg-pink hover:text-pink-ink`}
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} noValidate className="mt-2 sm:pl-[42px]">
          <label htmlFor={`edit-${r.id}`} className="sr-only">
            Edit your reply
          </label>
          <textarea
            id={`edit-${r.id}`}
            rows={3}
            maxLength={BODY_MAX}
            value={draft}
            autoFocus
            onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
            onChange={(e) => {
              setDraft(e.target.value);
              setError('');
            }}
            onKeyDown={onKeyDown}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `edit-${r.id}-error` : undefined}
            className={`${ui.inputBase} resize-y rounded-2xl px-3.5 py-2 text-base`}
          />
          {error && (
            <p id={`edit-${r.id}-error`} role="alert" className={`mt-1 ${ui.error}`}>
              {error}
            </p>
          )}
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className={`${smallButton} border-[1.5px] border-ink hover:bg-mist`}>
              Cancel
            </button>
            <button type="submit" disabled={update.isPending} className={`${smallButton} bg-ink text-white hover:bg-ink/85 disabled:opacity-50`}>
              {update.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-1.5 text-[15px] leading-relaxed whitespace-pre-wrap wrap-anywhere sm:pl-[42px]">{r.body}</p>
      )}

      {confirming && (
        <div role="group" aria-label="Delete this reply?" className="mt-2 flex flex-wrap items-center justify-end gap-2">
          <span className="text-sm font-bold">Delete this reply?</span>
          <button
            type="button"
            onClick={onDelete}
            disabled={remove.isPending}
            className={`${smallButton} border-[1.5px] border-pink-ink bg-pink text-pink-ink`}
          >
            {remove.isPending ? 'Deleting…' : 'Delete'}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={`${smallButton} border-[1.5px] border-ink hover:bg-mist`}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

// A compact reply box: two lines, growing only if you drag it, with the button beside it.
function ReplyForm({ threadId }: { threadId: string }) {
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const create = useCreateReply();
  const toast = useToast();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      setError('Write a reply first.');
      return;
    }
    create.mutate(
      { threadId, body: body.trim() },
      {
        onSuccess: () => {
          setBody('');
          toast('Reply posted.');
        },
        onError: (err) => setError(errorText(err, "Couldn't post your reply. Check your connection and try again.")),
      },
    );
  };

  const left = BODY_MAX - body.length;

  return (
    <form onSubmit={submit} noValidate className="mt-6">
      <label htmlFor="reply" className="sr-only">
        Write a reply
      </label>
      <div className="flex items-end gap-2">
        <textarea
          id="reply"
          rows={2}
          maxLength={BODY_MAX}
          value={body}
          placeholder="Write a reply…"
          onChange={(e) => {
            setBody(e.target.value);
            setError('');
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'reply-error' : undefined}
          className={`${ui.inputBase} min-h-11 flex-1 resize-y rounded-[20px] px-4 py-2.5 text-base`}
        />
        <button type="submit" disabled={create.isPending} className={ui.primary}>
          {create.isPending ? 'Posting…' : 'Reply'}
        </button>
      </div>
      {error && (
        <p id="reply-error" role="alert" className={`mt-1.5 ${ui.error}`}>
          {error}
        </p>
      )}
      {left < 200 && (
        <p className={`mt-1.5 text-[13px] tabular-nums ${left < 20 ? 'font-bold text-pink-ink' : 'text-muted'}`}>{left} left</p>
      )}
    </form>
  );
}
