import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { BODY_MAX, COURSE_CODE, DiscussionError, PLACE_MAX, TITLE_MAX } from '../../api/discussions';
import { localDate } from '../../localList';
import PageHeader from '../../components/PageHeader';
import { ArrowLeftIcon } from '../../components/icons';
import { useCollegeName } from '../../college';
import { useToast } from '../../toast';
import { ui } from '../../ui';
import type { ThreadKind } from '../../types';
import { useCreateThread } from './api';
import { KIND } from './labels';
import { readPrefill } from './prefill';

type Field = 'courseCode' | 'date' | 'time' | 'place' | 'title';

// Focus goes to the first field with a problem, in the order they appear.
const FIELD_ORDER: { field: Field; id: string }[] = [
  { field: 'courseCode', id: 'd-course' },
  { field: 'date', id: 'd-date' },
  { field: 'time', id: 'd-time' },
  { field: 'place', id: 'd-place' },
  { field: 'title', id: 'd-title' },
];
type Errors = Partial<Record<Field, string>>;

const KINDS: ThreadKind[] = ['DISCUSSION', 'SESSION', 'ANNOUNCEMENT'];

const HINTS: Record<ThreadKind, string> = {
  DISCUSSION: 'About one course: ask something or share a resource.',
  SESSION: 'A time and place to study one course together. Others can join.',
  ANNOUNCEMENT: 'For everyone. Pinned at the top of the board.',
};

const PLACEHOLDERS: Record<ThreadKind, string> = {
  DISCUSSION: 'Why does SJF need to know burst times in advance?',
  SESSION: 'DBMS past papers group',
  ANNOUNCEMENT: 'Extra class on Thursday at 4 pm',
};

export default function NewThreadPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const collegeName = useCollegeName();
  const create = useCreateThread();

  // Anyone can post any type. /discuss/new?type=session opens with Study session chosen.
  const [params] = useSearchParams();
  // "Ask for it" from the Library opens with the course code and a title filled in.
  const location = useLocation();
  const [prefill] = useState(() => readPrefill(location.state));
  const [kind, setKind] = useState<ThreadKind>(params.get('type') === 'session' ? 'SESSION' : 'DISCUSSION');
  const announcement = kind === 'ANNOUNCEMENT';
  const isSession = kind === 'SESSION';
  const today = localDate();

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');

  const [courseCode, setCourseCode] = useState(prefill.courseCode);
  const [title, setTitle] = useState(prefill.title);
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = courseCode.trim().toUpperCase();
    const next: Errors = {};
    // Discussions and sessions need a course; for an announcement it's optional.
    if (!code && !announcement) next.courseCode = 'Enter the course code.';
    else if (code && !COURSE_CODE.test(code)) next.courseCode = 'Use a course code like CS301: 2 to 4 letters, then 3 digits.';
    let startsAt: string | undefined;
    if (isSession) {
      if (!date) next.date = 'Pick the date.';
      else if (date < today) next.date = "The date can't be in the past.";
      if (!time) next.time = 'Pick the time.';
      if (date && time && !next.date) {
        const when = new Date(`${date}T${time}`);
        if (when.getTime() <= Date.now()) next.time = 'Pick a time later than now.';
        else startsAt = when.toISOString();
      }
      if (!place.trim()) next.place = 'Say where, e.g. Library room 2.';
    }
    if (!title.trim()) next.title = 'Give it a title.';
    setErrors(next);
    const first = FIELD_ORDER.find((f) => next[f.field]);
    if (first) {
      document.getElementById(first.id)?.focus();
      return;
    }
    create.mutate(
      {
        kind,
        courseCode: code || undefined,
        title: title.trim(),
        body: body.trim(),
        startsAt,
        place: isSession ? place.trim() : undefined,
      },
      {
        onSuccess: ({ id }) => {
          toast('Posted.');
          navigate(`/discuss/${id}`, { replace: true });
        },
      },
    );
  };

  const serverError =
    create.error instanceof DiscussionError
      ? create.error.message
      : create.error
        ? "Couldn't post it. Check your connection and try again."
        : '';

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/discuss" className={`inline-flex min-h-11 items-center gap-2 text-sm ${ui.link}`}>
        <ArrowLeftIcon className="h-4 w-4" />
        All discussions
      </Link>
      <div className="mt-2">
        <PageHeader
          title="New post"
          description={`Students and teachers at ${collegeName} will see it.`}
        />
      </div>

      <form onSubmit={submit} noValidate className={`mt-6 space-y-6 p-5 sm:p-6 ${ui.card}`}>
        <fieldset>
          <legend className={`${ui.label} mb-2`}>Type</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <label
                key={k}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-ink px-4 text-[15px] font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  kind === k ? 'bg-ink text-white' : 'bg-white hover:bg-mist'
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  checked={kind === k}
                  aria-describedby="kind-hint"
                  onChange={() => {
                    setKind(k);
                    setErrors({});
                  }}
                  className="sr-only"
                />
                {KIND[k].label}
              </label>
            ))}
          </div>
          <p id="kind-hint" className={`mt-2 ${ui.hint}`}>
            {HINTS[kind]}
          </p>
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor="d-course" className={ui.label}>
            Course code{announcement && <span className="font-medium text-muted"> (optional: leave empty for the whole college)</span>}
          </label>
          <input
            id="d-course"
            value={courseCode}
            onChange={(e) => {
              setCourseCode(e.target.value.toUpperCase());
              setErrors((x) => ({ ...x, courseCode: undefined }));
            }}
            placeholder="CS301"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={7}
            aria-invalid={errors.courseCode ? true : undefined}
            aria-describedby={errors.courseCode ? 'd-course-error' : undefined}
            className={`${ui.input} sm:max-w-48`}
          />
          {errors.courseCode && (
            <p id="d-course-error" className={ui.error}>
              {errors.courseCode}
            </p>
          )}
        </div>

        {isSession && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="d-date" className={ui.label}>
                Date
              </label>
              <input
                id="d-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((x) => ({ ...x, date: undefined, time: undefined }));
                }}
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={errors.date ? 'd-date-error' : undefined}
                className={ui.input}
              />
              {errors.date && (
                <p id="d-date-error" className={ui.error}>
                  {errors.date}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="d-time" className={ui.label}>
                Time
              </label>
              <input
                id="d-time"
                type="time"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  setErrors((x) => ({ ...x, time: undefined }));
                }}
                aria-invalid={errors.time ? true : undefined}
                aria-describedby={errors.time ? 'd-time-error' : undefined}
                className={ui.input}
              />
              {errors.time && (
                <p id="d-time-error" className={ui.error}>
                  {errors.time}
                </p>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="d-place" className={ui.label}>
                Place
              </label>
              <input
                id="d-place"
                value={place}
                maxLength={PLACE_MAX}
                onChange={(e) => {
                  setPlace(e.target.value);
                  setErrors((x) => ({ ...x, place: undefined }));
                }}
                placeholder="Library room 2"
                autoComplete="off"
                aria-invalid={errors.place ? true : undefined}
                aria-describedby={errors.place ? 'd-place-error' : undefined}
                className={ui.input}
              />
              {errors.place && (
                <p id="d-place-error" className={ui.error}>
                  {errors.place}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="d-title" className={ui.label}>
              Title
            </label>
            <span className="text-[13px] text-muted tabular-nums">{TITLE_MAX - title.length} left</span>
          </div>
          <input
            id="d-title"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((x) => ({ ...x, title: undefined }));
            }}
            placeholder={PLACEHOLDERS[kind]}
            autoComplete="off"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? 'd-title-error' : undefined}
            className={ui.input}
          />
          {errors.title && (
            <p id="d-title-error" className={ui.error}>
              {errors.title}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="d-body" className={ui.label}>
              Details <span className="font-medium text-muted">(optional)</span>
            </label>
            <span className={`text-[13px] tabular-nums ${BODY_MAX - body.length < 20 ? 'font-bold text-pink-ink' : 'text-muted'}`}>
              {BODY_MAX - body.length} left
            </span>
          </div>
          <textarea
            id="d-body"
            rows={6}
            maxLength={BODY_MAX}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={`${ui.inputBase} resize-y rounded-2xl px-4 py-2.5 text-base`}
          />
        </div>

        {serverError && (
          <p role="alert" className="rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-3 text-sm font-medium text-pink-ink">
            {serverError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <Link to="/discuss" className={ui.outline}>
            Cancel
          </Link>
          <button type="submit" disabled={create.isPending} className={ui.primary}>
            {create.isPending ? 'Posting…' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
}
