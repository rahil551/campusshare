import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AchievementError, DETAIL_MAX, TITLE_MAX, today } from '../../api/achievements';
import type { Achievement, AchievementCategory, Profile } from '../../types';
import { XIcon } from '../../components/icons';
import { ui } from '../../ui';
import AchievementCard from './AchievementCard';
import type { CardData } from './AchievementCard';
import { CATEGORIES, CATEGORY_STYLES } from './categoryStyles';
import { usePostAchievement } from './api';

const NO_REACTIONS = {
  counts: { LOVE: 0, FIRE: 0, STAR: 0, CHEER: 0 },
  mine: { LOVE: false, FIRE: false, STAR: false, CHEER: false },
};

// A sheet that slides up on phones and sits in the middle on bigger screens.
// Uses <dialog>, so Escape closes it and focus stays inside while it is open.
export default function PostAchievementSheet({
  open,
  onClose,
  onPosted,
  me,
}: {
  open: boolean;
  onClose: () => void;
  onPosted: (created: Achievement) => void;
  me: Profile;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AchievementCategory>('HACKATHON');
  const [detail, setDetail] = useState('');
  const [achievedOn, setAchievedOn] = useState(today);
  const [dateError, setDateError] = useState('');
  const post = usePostAchievement();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const reset = () => {
    setTitle('');
    setCategory('HACKATHON');
    setDetail('');
    setAchievedOn(today());
    setDateError('');
    post.reset();
  };

  const max = today();
  const canPost = title.trim().length > 0 && !post.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canPost) return;
    if (!achievedOn || achievedOn > max) {
      setDateError(!achievedOn ? 'Pick the date.' : "The date can't be in the future.");
      return;
    }
    post.mutate(
      { category, title: title.trim(), detail: detail.trim() || undefined, achievedOn },
      {
        onSuccess: (created) => {
          reset();
          onPosted(created);
        },
      },
    );
  };

  const preview: CardData = {
    category,
    title: title.trim() || 'Your achievement',
    detail: detail.trim() || null,
    achievedOn: achievedOn && achievedOn <= max ? achievedOn : max,
    hasProof: false,
    author: { id: me.id, name: me.displayName, branch: null },
    ...NO_REACTIONS,
  };

  const serverError =
    post.error instanceof AchievementError ? post.error.message : post.error ? "Couldn't post it. Check your connection and try again." : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="post-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the dimmed backdrop (the dialog element itself) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] border-[1.5px] border-b-0 border-ink bg-white p-0 text-ink backdrop:bg-ink/45 sm:m-auto sm:max-w-[420px] sm:rounded-[28px] sm:border-b-[1.5px]"
    >
      <form onSubmit={submit} className="flex flex-col gap-5 p-5 sm:p-6" noValidate>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="post-title" className="text-[24px] leading-tight font-extrabold tracking-tight">
              Post an achievement
            </h2>
            <p className="text-sm text-muted">Everyone at {me.college.shortName} will see it.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink hover:bg-mist ${ui.focus}`}
          >
            <XIcon />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ach-title" className={ui.label}>
            What did you achieve?
          </label>
          <input
            id="ach-title"
            className={ui.input}
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="First place at a regional hackathon"
            autoComplete="off"
            required
          />
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className={`${ui.label} mb-1.5`}>Category</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const checked = c === category;
              return (
                <label
                  key={c}
                  className={`relative inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-ink px-4 text-[15px] font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    checked ? 'bg-ink text-white' : 'bg-white hover:bg-mist'
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={c}
                    checked={checked}
                    onChange={() => setCategory(c)}
                    className="sr-only"
                  />
                  {CATEGORY_STYLES[c].label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="ach-detail" className={ui.label}>
              A line or two about it <span className="font-medium text-muted">(optional)</span>
            </label>
            <span className={`text-[13px] tabular-nums ${DETAIL_MAX - detail.length < 20 ? 'font-bold text-pink-ink' : 'text-muted'}`} aria-live="polite">
              {DETAIL_MAX - detail.length} left
            </span>
          </div>
          <textarea
            id="ach-detail"
            rows={3}
            maxLength={DETAIL_MAX}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className={`${ui.inputBase} resize-none rounded-2xl px-4 py-2.5 text-base`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ach-date" className={ui.label}>
            When
          </label>
          <input
            id="ach-date"
            type="date"
            className={ui.input}
            value={achievedOn}
            max={max}
            onChange={(e) => {
              setAchievedOn(e.target.value);
              setDateError('');
            }}
            aria-invalid={dateError ? true : undefined}
            aria-describedby={dateError ? 'ach-date-error' : undefined}
            required
          />
          {dateError && (
            <p id="ach-date-error" className={ui.error}>
              {dateError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <p className={ui.label} id="ach-preview">
            Preview
          </p>
          <div inert aria-hidden="true">
            <AchievementCard achievement={preview} size="compact" />
          </div>
        </div>

        {serverError && (
          <p role="alert" className="rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-3 text-sm font-medium text-pink-ink">
            {serverError}
          </p>
        )}

        <button type="submit" disabled={!canPost} className={`w-full ${ui.primary}`}>
          {post.isPending ? 'Posting…' : `Post to ${me.college.shortName}`}
        </button>
      </form>
    </dialog>
  );
}
