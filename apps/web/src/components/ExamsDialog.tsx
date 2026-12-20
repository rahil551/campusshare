import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { COURSE_CODE, formatExamDate, formatTime } from '../exams';
import type { Exam } from '../exams';
import { localDate } from '../localList';
import { useToast } from '../toast';
import { ui } from '../ui';
import { TrashIcon, XIcon } from './icons';

type Field = 'courseCode' | 'date';

// "Your exams": the student's list of upcoming exams, with a form to add one.
// A <dialog>, so Escape closes it and focus stays inside while it is open.
export default function ExamsDialog({
  open,
  onClose,
  exams,
  onAdd,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  exams: Exam[];
  onAdd: (exam: Omit<Exam, 'id'>) => void;
  onRemove: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const toast = useToast();
  const today = localDate();
  const [courseCode, setCourseCode] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [room, setRoom] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const code = courseCode.trim().toUpperCase();
    const next: Partial<Record<Field, string>> = {};
    if (!COURSE_CODE.test(code)) next.courseCode = code ? 'Use a course code like CS301.' : 'Enter the course code.';
    if (!date) next.date = 'Pick the date.';
    else if (date < today) next.date = "The date can't be in the past.";
    setErrors(next);
    if (next.courseCode || next.date) {
      document.getElementById(next.courseCode ? 'exam-code' : 'exam-date')?.focus();
      return;
    }
    onAdd({ courseCode: code, name: name.trim(), date, time, room: room.trim() });
    toast(`Added ${code} on ${formatExamDate(date)}.`);
    setCourseCode('');
    setName('');
    setDate('');
    setTime('');
    setRoom('');
    document.getElementById('exam-code')?.focus();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="exams-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] border-[1.5px] border-b-0 border-ink bg-white p-0 text-ink backdrop:bg-ink/45 sm:m-auto sm:max-w-lg sm:rounded-[28px] sm:border-b-[1.5px]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="exams-title" className="text-[24px] leading-tight font-extrabold tracking-tight">
              Your exams
            </h2>
            <p className="text-sm text-muted">Saved on this device. Home counts down to the next one.</p>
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

        {exams.length > 0 ? (
          <ul className="mt-5 divide-y-[1.5px] divide-mist rounded-[20px] border-[1.5px] border-ink">
            {exams.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="font-bold wrap-anywhere">
                    {e.courseCode}
                    {e.name && <span className="font-medium"> · {e.name}</span>}
                  </p>
                  <p className="text-[13px] text-muted">
                    {[formatExamDate(e.date), formatTime(e.time), e.room].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(e.id)}
                  aria-label={`Remove ${e.courseCode} on ${formatExamDate(e.date)}`}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-pink hover:text-pink-ink ${ui.focus}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 rounded-[20px] bg-mist p-4 text-sm">No upcoming exams yet. Add your first one below.</p>
        )}

        <form onSubmit={add} noValidate className="mt-6 space-y-4">
          <h3 className="font-extrabold">Add an exam</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="exam-code" className={ui.label}>
                Course code
              </label>
              <input
                id="exam-code"
                value={courseCode}
                maxLength={7}
                onChange={(e) => {
                  setCourseCode(e.target.value.toUpperCase());
                  setErrors((x) => ({ ...x, courseCode: undefined }));
                }}
                placeholder="CS301"
                autoComplete="off"
                autoCapitalize="characters"
                aria-invalid={errors.courseCode ? true : undefined}
                aria-describedby={errors.courseCode ? 'exam-code-error' : undefined}
                className={ui.input}
              />
              {errors.courseCode && (
                <p id="exam-code-error" className={ui.error}>
                  {errors.courseCode}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="exam-name" className={ui.label}>
                Name <span className="font-medium text-muted">(optional)</span>
              </label>
              <input
                id="exam-name"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                placeholder="DBMS end-sem"
                autoComplete="off"
                className={ui.input}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="exam-date" className={ui.label}>
                Date
              </label>
              <input
                id="exam-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((x) => ({ ...x, date: undefined }));
                }}
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={errors.date ? 'exam-date-error' : undefined}
                className={ui.input}
              />
              {errors.date && (
                <p id="exam-date-error" className={ui.error}>
                  {errors.date}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="exam-time" className={ui.label}>
                Time <span className="font-medium text-muted">(optional)</span>
              </label>
              <input id="exam-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={ui.input} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="exam-room" className={ui.label}>
                Room <span className="font-medium text-muted">(optional)</span>
              </label>
              <input
                id="exam-room"
                value={room}
                maxLength={30}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="LH-2"
                autoComplete="off"
                className={ui.input}
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={onClose} className={ui.outline}>
              Done
            </button>
            <button type="submit" className={ui.primary}>
              Add exam
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
