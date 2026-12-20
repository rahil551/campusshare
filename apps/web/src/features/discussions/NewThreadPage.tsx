import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BODY_MAX, COURSE_CODE, DiscussionError, TITLE_MAX } from '../../api/discussions';
import { listCourses } from '../../api/courses';
import { getMe } from '../../api/me';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import { isTeacher } from '../../roles';
import { ArrowLeftIcon } from '../../components/icons';
import { useCollegeName } from '../../college';
import { useToast } from '../../toast';
import { ui } from '../../ui';
import type { ThreadKind } from '../../types';
import { useCreateThread } from './api';
import { KIND } from './labels';
import { readPrefill } from './prefill';

type Field = 'courseCode' | 'title';

// Focus goes to the first field with a problem, in the order they appear.
const FIELD_ORDER: { field: Field; id: string }[] = [
  { field: 'courseCode', id: 'd-course' },
  { field: 'title', id: 'd-title' },
];
type Errors = Partial<Record<Field, string>>;

const KINDS: ThreadKind[] = ['DISCUSSION', 'ANNOUNCEMENT'];

const HINTS: Record<ThreadKind, string> = {
  DISCUSSION: 'About one course: ask something or share a resource.',
  ANNOUNCEMENT: 'For a course you teach, or the whole college. Pinned at the top of the board.',
};

const PLACEHOLDERS: Record<ThreadKind, string> = {
  DISCUSSION: 'Why does SJF need to know burst times in advance?',
  ANNOUNCEMENT: 'Extra class on Thursday at 4 pm',
};

export default function NewThreadPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const collegeName = useCollegeName();
  const create = useCreateThread();

  // Anyone can start a discussion; only teachers (and admins) can post announcements,
  // for a course they teach or the whole college. The server checks this too.
  // "Ask for it" from the Library opens with the course code and a title filled in;
  // a teacher's "Post announcement" opens with Announcement and the course chosen.
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const teacher = isTeacher(me.data?.role);
  const courses = useQuery({ queryKey: ['courses', 'list'], queryFn: listCourses, enabled: teacher });
  const myCourses = (courses.data ?? []).filter((c) => c.canManage);
  const kinds: ThreadKind[] = teacher ? KINDS : ['DISCUSSION'];

  const location = useLocation();
  const [prefill] = useState(() => readPrefill(location.state));
  const [kind, setKind] = useState<ThreadKind>(prefill.announcement && teacher ? 'ANNOUNCEMENT' : 'DISCUSSION');
  const announcement = kind === 'ANNOUNCEMENT';

  const [courseCode, setCourseCode] = useState(prefill.courseCode);
  // An announcement's course must be one the teacher teaches; anything else means the whole college.
  const announcementCourse = myCourses.some((c) => c.code === courseCode) ? courseCode : '';
  const [title, setTitle] = useState(prefill.title);
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = (announcement ? announcementCourse : courseCode).trim().toUpperCase();
    const next: Errors = {};
    // Discussions need a course; for an announcement it's optional.
    if (!code && !announcement) next.courseCode = 'Enter the course code.';
    else if (code && !COURSE_CODE.test(code)) next.courseCode = 'Use a course code like CS301: 2 to 4 letters, then 3 digits.';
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
        {kinds.length > 1 && (
        <fieldset>
          <legend className={`${ui.label} mb-2`}>Type</legend>
          <div className="flex flex-wrap gap-2">
            {kinds.map((k) => (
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
        )}

        {announcement ? (
          <div className="space-y-1.5">
            <label htmlFor="d-course" className={ui.label}>
              For
            </label>
            <Select
              id="d-course"
              value={announcementCourse}
              onChange={(e) => setCourseCode(e.target.value)}
              className="sm:max-w-96"
            >
              <option value="">The whole college</option>
              {myCourses.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </Select>
            {courses.isSuccess && myCourses.length === 0 && (
              <p className={ui.hint}>No courses list you as their teacher, so this goes to the whole college.</p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="d-course" className={ui.label}>
              Course code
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
