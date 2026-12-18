import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadFile } from '../api/files';
import type { NewFileInput } from '../api/files';
import { SUBJECTS, YEARS } from '../constants';
import { formatSize } from '../format';
import type { FileItem } from '../types';

const MAX_BYTES = 50 * 1024 * 1024;
const ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg';
const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;

type Field = 'file' | 'title' | 'subject' | 'courseCode' | 'year';
type Errors = Partial<Record<Field, string>>;

const input = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2 aria-[invalid=true]:border-red-600';

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-red-700">
      {message}
    </p>
  );
}

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [year, setYear] = useState('');
  const [visibility, setVisibility] = useState<FileItem['visibility']>('PRIVATE');
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState(0);
  const [fileInputKey, setFileInputKey] = useState(0);

  const queryClient = useQueryClient();
  const upload = useMutation({
    mutationFn: (vars: { input: NewFileInput; file: File }) =>
      uploadFile(vars.input, vars.file, setProgress),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files'] }),
  });

  function validate(): Errors {
    const e: Errors = {};
    if (!file) e.file = 'Choose a file to upload.';
    else if (file.size === 0) e.file = 'This file is empty.';
    else if (file.size > MAX_BYTES) e.file = `This file is ${formatSize(file.size)}. The limit is 50 MB.`;
    if (title.trim().length < 3) e.title = 'Give it a title of at least 3 characters.';
    if (!subject) e.subject = 'Pick a subject.';
    if (!COURSE_CODE.test(courseCode.trim().toUpperCase())) e.courseCode = 'Use a course code like CS301.';
    if (!year) e.year = 'Pick a year.';
    return e;
  }

  function submit() {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !file) return;
    upload.mutate({
      input: {
        title: title.trim(),
        subject,
        courseCode: courseCode.trim().toUpperCase(),
        year: Number(year),
        visibility,
      },
      file,
    });
  }

  function startAgain() {
    upload.reset();
    setFile(null);
    setFileInputKey((k) => k + 1);
    setTitle('');
    setSubject('');
    setCourseCode('');
    setYear('');
    setVisibility('PRIVATE');
    setErrors({});
    setProgress(0);
  }

  if (upload.isSuccess) {
    return (
      <div className="max-w-xl rounded-lg border border-green-200 bg-green-50 p-6">
        <h1 className="text-xl font-semibold text-green-900">Uploaded</h1>
        <p className="mt-1 text-green-900">â€œ{upload.data.title}â€ is now in your files.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to={`/files/${upload.data.id}`}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Open it
          </Link>
          <Link to="/mine" className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100">
            My files
          </Link>
          <button
            type="button"
            onClick={startAgain}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100"
          >
            Upload another
          </button>
        </div>
      </div>
    );
  }

  const busy = upload.isPending;

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold">Upload</h1>
      <p className="mt-1 text-sm text-gray-600">Share notes or a past paper. Files are private unless you make them public.</p>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-6"
      >
        <fieldset disabled={busy} className="space-y-5">
          <div className="space-y-1">
            <label htmlFor="file" className="block text-sm font-medium">File</label>
            <input
              key={fileInputKey}
              id="file"
              type="file"
              accept={ACCEPT}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              aria-invalid={!!errors.file}
              aria-describedby="file-help file-error"
              className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-200 file:px-4 file:py-2 file:font-medium hover:file:bg-gray-300"
            />
            <p id="file-help" className="text-sm text-gray-600">
              {file ? `${file.name} Â· ${formatSize(file.size)}` : 'PDF, Word, PowerPoint or image, up to 50 MB.'}
            </p>
            <FieldError id="file-error" message={errors.file} />
          </div>

          <div className="space-y-1">
            <label htmlFor="title" className="block text-sm font-medium">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. DBMS 2024 end-sem paper"
              maxLength={120}
              aria-invalid={!!errors.title}
              aria-describedby="title-error"
              className={input}
            />
            <FieldError id="title-error" message={errors.title} />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="subject" className="block text-sm font-medium">Subject</label>
              <select
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                aria-invalid={!!errors.subject}
                aria-describedby="subject-error"
                className={input}
              >
                <option value="">Chooseâ€¦</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <FieldError id="subject-error" message={errors.subject} />
            </div>
            <div className="space-y-1">
              <label htmlFor="courseCode" className="block text-sm font-medium">Course code</label>
              <input
                id="courseCode"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="CS301"
                autoCapitalize="characters"
                aria-invalid={!!errors.courseCode}
                aria-describedby="courseCode-error"
                className={`${input} uppercase`}
              />
              <FieldError id="courseCode-error" message={errors.courseCode} />
            </div>
            <div className="space-y-1">
              <label htmlFor="year" className="block text-sm font-medium">Year</label>
              <select
                id="year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                aria-invalid={!!errors.year}
                aria-describedby="year-error"
                className={input}
              >
                <option value="">Chooseâ€¦</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <FieldError id="year-error" message={errors.year} />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Who can see it?</legend>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                name="visibility"
                value="PRIVATE"
                checked={visibility === 'PRIVATE'}
                onChange={() => setVisibility('PRIVATE')}
                className="mt-1"
              />
              <span>
                <span className="font-medium">Private</span>
                <span className="block text-sm text-gray-600">Only you</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                name="visibility"
                value="PUBLIC"
                checked={visibility === 'PUBLIC'}
                onChange={() => setVisibility('PUBLIC')}
                className="mt-1"
              />
              <span>
                <span className="font-medium">Public</span>
                <span className="block text-sm text-gray-600">Every signed-in student at your college</span>
              </span>
            </label>
          </fieldset>

          {busy && (
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Uploadingâ€¦</span>
                <span>{progress}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-2 overflow-hidden rounded-full bg-gray-200"
              >
                <div className="h-full bg-blue-700 motion-safe:transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {upload.isError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              The upload failed. Check your connection and press Upload again.
            </div>
          )}

          <button
            type="submit"
            className="rounded-md bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {busy ? 'Uploadingâ€¦' : 'Upload'}
          </button>
        </fieldset>
      </form>
    </div>
  );
}
