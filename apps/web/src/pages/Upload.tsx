import { useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isPastPaper, listMyFiles, listPublicFiles, uploadFile } from '../api/files';
import type { NewFileInput } from '../api/files';
import { getMe } from '../api/me';
import { YEARS } from '../constants';
import { useCollegeName } from '../college';
import { formatSize } from '../format';
import { describeAccess, EVERYONE, ordinal } from '../audience';
import { DOC_TYPES, docTypeLabel, fileKind, subjectTone } from '../styles';
import AudiencePicker from '../components/AudiencePicker';
import LibraryCard from '../components/LibraryCard';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import { AlertIcon, ArrowRightIcon, CheckIcon, FileIcon, UploadIcon, XIcon } from '../components/icons';
import { ui } from '../ui';
import type { Access, DocType } from '../types';

const PRIVATE: Access = { visibility: 'PRIVATE', audience: EVERYONE };

const MAX_BYTES = 50 * 1024 * 1024;
const TITLE_MAX = 120;
const SUBJECT_MAX = 100;
// Same list as the backend (file-svc EXTENSIONS). Old .doc and .ppt files are not accepted.
const EXTENSIONS = ['.pdf', '.docx', '.pptx', '.png', '.jpg', '.jpeg'];
const ACCEPT = EXTENSIONS.join(',');

function hasAllowedType(file: File): boolean {
  const name = file.name.toLowerCase();
  return EXTENSIONS.some((ext) => name.endsWith(ext));
}
const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

type Field = 'file' | 'docType' | 'title' | 'subject' | 'courseCode' | 'year';
type Errors = Partial<Record<Field, string>>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={ui.error}>
      {message}
    </p>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={`${ui.card} p-5 sm:p-6`} aria-labelledby={id}>
      <h2 id={id} className="text-lg font-extrabold">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<DocType | ''>('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [year, setYear] = useState('');
  const [access, setAccess] = useState<Access>(PRIVATE);
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState(0);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Fixed once, so the preview's date doesn't change on every keystroke.
  const [openedAt] = useState(() => new Date());

  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  // Faculty, staff and admins can also share with "faculty only".
  const isTeacher = !!me.data && me.data.role !== 'STUDENT';
  const collegeName = useCollegeName();
  const queryClient = useQueryClient();
  const upload = useMutation({
    mutationFn: (vars: { input: NewFileInput; file: File }) => uploadFile(vars.input, vars.file, setProgress),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files'] }),
  });
  const busy = upload.isPending;

  // Duplicate check: a past paper with the same course code, year and type may already be
  // shared. Only past papers: one course has many different sets of notes. Never blocks
  // the upload (it may be another set, or a better scan).
  const dupCode = courseCode.trim().toUpperCase();
  const checkDuplicates = !!docType && isPastPaper({ docType }) && COURSE_CODE.test(dupCode) && !!year;
  const libraryPapers = useQuery({
    queryKey: ['files', 'public', { q: '', year: '', pastPapersOnly: true, sort: 'downloads' }],
    queryFn: () => listPublicFiles({ pastPapersOnly: true, sort: 'downloads' }),
    enabled: checkDuplicates,
  });
  const myFiles = useQuery({ queryKey: ['files', 'mine'], queryFn: listMyFiles, enabled: checkDuplicates });
  const duplicates = checkDuplicates
    ? [...(libraryPapers.data ?? []), ...(myFiles.data ?? [])]
        .filter((f) => f.courseCode === dupCode && f.year === Number(year) && f.docType === docType)
        .filter((f, i, list) => list.findIndex((g) => g.id === f.id) === i)
    : [];

  function validate(): Errors {
    const e: Errors = {};
    if (!file) e.file = 'Choose a file to upload.';
    else if (!hasAllowedType(file)) e.file = 'Use a PDF, Word (.docx), PowerPoint (.pptx), PNG or JPG file.';
    else if (file.size === 0) e.file = 'This file is empty.';
    else if (file.size > MAX_BYTES) e.file = `This file is ${formatSize(file.size)}. The limit is 50 MB.`;
    if (!docType) e.docType = 'Pick what kind of file it is.';
    if (title.trim().length < 3) e.title = 'Give it a title of at least 3 characters.';
    if (subject.trim().length < 2) e.subject = 'Type the subject, e.g. Operating Systems.';
    if (!COURSE_CODE.test(courseCode.trim().toUpperCase())) e.courseCode = 'Use a course code like CS301.';
    if (!year) e.year = 'Pick a year.';
    return e;
  }

  function submit() {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !file || !docType) return;
    upload.mutate({
      input: {
        docType,
        title: title.trim(),
        subject: subject.trim(),
        courseCode: courseCode.trim().toUpperCase(),
        year: Number(year),
        ...access,
      },
      file,
    });
  }

  function chooseFile(next: File | null) {
    setFile(next);
    setErrors((e) => ({ ...e, file: undefined }));
  }

  function clearFile() {
    chooseFile(null);
    setFileInputKey((k) => k + 1);
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) chooseFile(dropped);
  }

  function startAgain() {
    upload.reset();
    setFile(null);
    setFileInputKey((k) => k + 1);
    setDocType('');
    setTitle('');
    setSubject('');
    setCourseCode('');
    setYear('');
    setAccess(PRIVATE);
    setErrors({});
    setProgress(0);
  }

  if (upload.isSuccess) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-ink bg-emerald text-emerald-ink">
          <CheckIcon className="h-8 w-8" />
        </span>
        <h1 className={`mt-5 ${ui.title}`}>Uploaded</h1>
        <p className={ui.lead}>
          Visible to: <span className="font-bold text-ink">{describeAccess(upload.data, collegeName)}</span>
        </p>
        <div className="mx-auto mt-8 max-w-sm text-left">
          <LibraryCard file={{ ...upload.data, downloads: 0 }} />
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={`/files/${upload.data.id}`} className={ui.primary}>Open it</Link>
          <Link to="/mine" className={ui.outline}>My files</Link>
          <button type="button" onClick={startAgain} className={ui.outline}>Upload another</button>
        </div>
      </div>
    );
  }

  const tone = file ? subjectTone(subject.trim() || 'File') : null;
  const preview = {
    id: 'preview',
    title: title.trim() || 'Your title appears here',
    subject: subject.trim() || 'Subject',
    courseCode: courseCode.trim().toUpperCase() || 'CODE',
    year: year ? Number(year) : 1,
    // No tag on the preview until a type is picked.
    docType: docType || ('OTHER' as const),
    ownerName: me.data?.displayName ?? 'You',
    sizeBytes: file?.size ?? 0,
    createdAt: openedAt.toISOString(),
    originalName: file?.name ?? 'file',
    downloads: 0,
    ...access,
  };

  return (
    <div>
      <PageHeader
        title="Upload"
        description="Share notes or a past paper. It stays private until you choose who can see it."
      />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]"
      >
        <fieldset disabled={busy} className="min-w-0 space-y-6">
          <Section id="upload-file" title="Choose a file">
            {/* The real file input is hidden; this box shows a focus ring when it has keyboard focus. */}
            <div className="rounded-[20px] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink">
            {file ? (
              <div className="flex items-center gap-4 rounded-[20px] border-[1.5px] border-ink bg-mist/60 p-3">
                <span
                  aria-hidden="true"
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[1.5px] border-ink text-[11px] font-extrabold tracking-wider ${tone?.bg} ${tone?.text}`}
                >
                  {fileKind({ originalName: file.name })}
                </span>
                <p className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{file.name}</span>
                  <span id="file-help" className="text-sm text-muted">{formatSize(file.size)}</span>
                </p>
                <label htmlFor="file" className={`${ui.outline} cursor-pointer`}>Change</label>
                <button type="button" onClick={clearFile} aria-label="Remove file" className={`rounded-full p-3 hover:bg-white ${ui.focus}`}>
                  <XIcon />
                </button>
              </div>
            ) : (
              <label
                htmlFor="file"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[20px] border-[1.5px] border-dashed px-6 py-10 text-center transition-colors ${
                  errors.file
                    ? 'border-pink-ink bg-pink/40'
                    : dragging
                      ? 'border-ink bg-mint'
                      : 'border-ink bg-mist/60 hover:bg-mist'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-ink bg-white">
                  <UploadIcon className="h-6 w-6" />
                </span>
                <span className="mt-3 font-extrabold">
                  {dragging ? 'Drop it here' : 'Choose a file or drag it here'}
                </span>
                <span id="file-help" className="mt-1 text-sm text-muted">
                  PDF, Word (.docx), PowerPoint (.pptx), PNG or JPG, up to 50 MB
                </span>
              </label>
            )}
            <input
              key={fileInputKey}
              id="file"
              type="file"
              accept={ACCEPT}
              onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
              aria-invalid={!!errors.file}
              aria-describedby="file-help file-error"
              className="sr-only"
            />
            </div>
            <div className="mt-2">
              <FieldError id="file-error" message={errors.file} />
            </div>
          </Section>

          <Section id="upload-details" title="Describe it">
            <div className="space-y-5">
              <fieldset className="space-y-2" aria-describedby="docType-error">
                <legend className={`${ui.label} mb-2`}>Type</legend>
                <div className="flex flex-wrap gap-2">
                  {DOC_TYPES.map((d) => (
                    <label
                      key={d.value}
                      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] px-4 text-[15px] font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                        docType === d.value
                          ? 'border-ink bg-ink text-white'
                          : errors.docType
                            ? 'border-pink-ink bg-pink/30 hover:bg-pink/50'
                            : 'border-ink bg-white hover:bg-mist'
                      }`}
                    >
                      <input
                        type="radio"
                        name="docType"
                        value={d.value}
                        checked={docType === d.value}
                        onChange={() => {
                          setDocType(d.value);
                          setErrors((x) => ({ ...x, docType: undefined }));
                        }}
                        className="sr-only"
                      />
                      {d.label}
                    </label>
                  ))}
                </div>
                <FieldError id="docType-error" message={errors.docType} />
              </fieldset>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="title" className={ui.label}>Title</label>
                  <span className="text-xs text-muted tabular-nums" aria-hidden="true">{title.length}/{TITLE_MAX}</span>
                </div>
                <input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. DBMS 2024 end-sem paper"
                  maxLength={TITLE_MAX}
                  aria-invalid={!!errors.title}
                  aria-describedby="title-error"
                  className={ui.input}
                />
                <FieldError id="title-error" message={errors.title} />
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="subject" className={ui.label}>Subject</label>
                  <input
                    id="subject"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setErrors((x) => ({ ...x, subject: undefined }));
                    }}
                    placeholder="e.g. Operating Systems"
                    maxLength={SUBJECT_MAX}
                    autoComplete="off"
                    aria-invalid={!!errors.subject}
                    aria-describedby="subject-error"
                    className={ui.input}
                  />
                  <FieldError id="subject-error" message={errors.subject} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="courseCode" className={ui.label}>Course code</label>
                  <input
                    id="courseCode"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="CS301"
                    autoCapitalize="characters"
                    aria-invalid={!!errors.courseCode}
                    aria-describedby="courseCode-error"
                    className={`${ui.input} uppercase placeholder:normal-case`}
                  />
                  <FieldError id="courseCode-error" message={errors.courseCode} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="year" className={ui.label}>Year</label>
                  <Select
                    id="year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    aria-invalid={!!errors.year}
                    aria-describedby="year-error"
                  >
                    <option value="">Choose…</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{ordinal(y)} year</option>
                    ))}
                  </Select>
                  <FieldError id="year-error" message={errors.year} />
                </div>
              </div>

              <div aria-live="polite">
                {duplicates.length > 0 && docType && (
                  <div className="rounded-[20px] border-[1.5px] border-ink bg-mist p-4">
                    <p className="flex items-start gap-2 font-bold">
                      <FileIcon className="mt-0.5 h-5 w-5 shrink-0" />
                      {duplicates.length === 1 ? 'This may already be shared' : `${duplicates.length} similar files are already shared`}:{' '}
                      {dupCode} {ordinal(Number(year))} year {docTypeLabel(docType).toLowerCase()}
                    </p>
                    <ul className="mt-2 space-y-1.5 pl-7 text-sm">
                      {duplicates.slice(0, 3).map((f) => (
                        <li key={f.id} className="flex flex-wrap items-center gap-x-2">
                          <span className="font-bold">“{f.title}”</span>
                          <span className="text-muted">
                            {f.ownerId === me.data?.id
                              ? `you uploaded it${f.visibility === 'PRIVATE' ? ' (private)' : ''}`
                              : `shared by ${f.ownerName}`}
                          </span>
                          <a
                            href={`/files/${f.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 ${ui.link}`}
                          >
                            Open in a new tab
                            <ArrowRightIcon className="h-3.5 w-3.5" />
                          </a>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 pl-7 text-sm text-muted">
                      If yours is different, like another set or a clearer scan, you can still upload it.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section id="upload-access" title="Who can see it?">
            <AudiencePicker value={access} onChange={setAccess} hideLegend allowFaculty={isTeacher} />
          </Section>
        </fieldset>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <p className="text-sm font-bold">Preview</p>
          <div aria-hidden="true">
            <LibraryCard file={preview} preview />
          </div>
          <p className="text-sm text-muted">This is how it will look to the people who can see it.</p>

          {busy && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>Uploading…</span>
                <span>{progress}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-3 overflow-hidden rounded-full border-[1.5px] border-ink bg-mist"
              >
                <div className="h-full bg-emerald motion-safe:transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {upload.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-4 text-sm font-medium text-pink-ink"
            >
              <AlertIcon className="mt-px h-5 w-5 shrink-0" />
              {upload.error instanceof Error && upload.error.message
                ? upload.error.message
                : 'The upload failed. Check your connection and press Upload again.'}
            </div>
          )}

          <button type="submit" disabled={busy} className={`${ui.primary} w-full`}>
            <UploadIcon className="h-5 w-5" />
            {busy ? 'Uploading…' : 'Upload'}
          </button>
        </aside>
      </form>
    </div>
  );
}
