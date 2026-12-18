import { useId } from 'react';
import { COLLEGE_NAME } from '../constants';
import { describeAccess, EVERYONE, maxYearOfStudy, ordinal } from '../audience';
import type { Access, Programme } from '../types';

type Choice = 'PRIVATE' | 'ALL' | Programme;

const CHOICES: { value: Choice; label: string; hint: string }[] = [
  { value: 'PRIVATE', label: 'Only me', hint: 'Private: nobody else can find or open it' },
  { value: 'ALL', label: 'All students', hint: `Everyone at ${COLLEGE_NAME}` },
  { value: 'BTECH', label: 'B.Tech', hint: 'B.Tech students only' },
  { value: 'MTECH', label: 'M.Tech', hint: 'M.Tech students only' },
  { value: 'PHD', label: 'PhD', hint: 'PhD scholars only' },
];

const select = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2 sm:w-56';

function choiceOf({ visibility, audience }: Access): Choice {
  if (visibility === 'PRIVATE') return 'PRIVATE';
  return audience.programme ?? 'ALL';
}

export default function AudiencePicker({ value, onChange }: { value: Access; onChange: (next: Access) => void }) {
  const id = useId();
  const choice = choiceOf(value);
  const isPublic = value.visibility === 'PUBLIC';
  const maxYear = maxYearOfStudy(value.audience.programme);

  function choose(next: Choice) {
    if (next === 'PRIVATE') {
      onChange({ visibility: 'PRIVATE', audience: EVERYONE });
      return;
    }
    const programme = next === 'ALL' ? null : next;
    // Keep the chosen year if the new programme has it (M.Tech has no 3rd year).
    const year = isPublic ? value.audience.yearOfStudy : null;
    const keepYear = year !== null && year <= maxYearOfStudy(programme);
    onChange({ visibility: 'PUBLIC', audience: { programme, yearOfStudy: keepYear ? year : null } });
  }

  function chooseYear(raw: string) {
    onChange({ visibility: 'PUBLIC', audience: { ...value.audience, yearOfStudy: raw ? Number(raw) : null } });
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Who can see it?</legend>

      <div className="grid gap-2 sm:grid-cols-2">
        {CHOICES.map((c) => (
          <label
            key={c.value}
            className={`flex cursor-pointer items-start gap-2 rounded-md border bg-white p-3 ${
              choice === c.value ? 'border-blue-700 ring-1 ring-blue-700' : 'border-gray-300 hover:bg-gray-50'
            }`}
          >
            <input
              type="radio"
              name={`${id}-audience`}
              value={c.value}
              checked={choice === c.value}
              onChange={() => choose(c.value)}
              className="mt-1"
            />
            <span>
              <span className="font-medium">{c.label}</span>
              <span className="block text-sm text-gray-600">{c.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {isPublic && (
        <div className="space-y-1">
          <label htmlFor={`${id}-year`} className="block text-sm font-medium">Year of study</label>
          <select
            id={`${id}-year`}
            value={value.audience.yearOfStudy ?? ''}
            onChange={(e) => chooseYear(e.target.value)}
            className={select}
          >
            <option value="">All years</option>
            {Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => (
              <option key={y} value={y}>{ordinal(y)} year</option>
            ))}
          </select>
        </div>
      )}

      <p className="text-sm text-gray-700" aria-live="polite">
        Visible to: <span className="font-medium">{describeAccess(value, COLLEGE_NAME)}</span>
      </p>
    </fieldset>
  );
}
