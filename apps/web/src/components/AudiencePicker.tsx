import { useId } from 'react';
import { COLLEGE_NAME, PROGRAMMES } from '../constants';
import { describeAccess, EVERYONE, maxYearOfStudy, ordinal, sortProgrammes } from '../audience';
import type { Access, Programme } from '../types';

type Mode = 'PRIVATE' | 'ALL' | 'PROGRAMMES';

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: 'PRIVATE', label: 'Only me', hint: 'Private: nobody else can find or open it' },
  { value: 'ALL', label: 'All students', hint: `Everyone at ${COLLEGE_NAME}` },
  { value: 'PROGRAMMES', label: 'Selected programmes', hint: 'Choose B.Tech, M.Tech, PhD, or any mix' },
];

const PROGRAMME_HINTS: Record<Programme, string> = {
  BTECH: 'B.Tech students',
  MTECH: 'M.Tech students',
  PHD: 'PhD scholars',
};

function modeOf({ visibility, audience }: Access): Mode {
  if (visibility === 'PRIVATE') return 'PRIVATE';
  return audience.programmes.length ? 'PROGRAMMES' : 'ALL';
}

// Keep the chosen year only if one of the programmes has it (M.Tech has no 3rd year).
function fitYear(year: number | null, programmes: Programme[]): number | null {
  return year !== null && year <= maxYearOfStudy(programmes) ? year : null;
}

const card = (selected: boolean) =>
  `flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 ${
    selected ? 'border-blue-700 ring-1 ring-blue-700' : 'border-gray-300 hover:bg-gray-50'
  }`;

export default function AudiencePicker({ value, onChange }: { value: Access; onChange: (next: Access) => void }) {
  const id = useId();
  const mode = modeOf(value);
  const { programmes, yearOfStudy } = value.audience;
  const maxYear = maxYearOfStudy(programmes);

  function chooseMode(next: Mode) {
    if (next === 'PRIVATE') {
      onChange({ visibility: 'PRIVATE', audience: EVERYONE });
      return;
    }
    // Switching to "Selected programmes" starts with B.Tech ticked, so the list is never empty.
    const nextProgrammes: Programme[] = next === 'ALL' ? [] : programmes.length ? programmes : ['BTECH'];
    const year = value.visibility === 'PUBLIC' ? yearOfStudy : null;
    onChange({
      visibility: 'PUBLIC',
      audience: { programmes: nextProgrammes, yearOfStudy: fitYear(year, nextProgrammes) },
    });
  }

  function toggleProgramme(programme: Programme) {
    const next = programmes.includes(programme)
      ? programmes.filter((p) => p !== programme)
      : sortProgrammes([...programmes, programme]);
    if (next.length === 0) return; // at least one stays ticked; the last box is disabled anyway
    onChange({ visibility: 'PUBLIC', audience: { programmes: next, yearOfStudy: fitYear(yearOfStudy, next) } });
  }

  function chooseYear(raw: string) {
    onChange({ visibility: 'PUBLIC', audience: { programmes, yearOfStudy: raw ? Number(raw) : null } });
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Who can see it?</legend>

      <div className="space-y-2">
        {MODES.map((m) => (
          <label key={m.value} className={card(mode === m.value)}>
            <input
              type="radio"
              name={`${id}-mode`}
              value={m.value}
              checked={mode === m.value}
              onChange={() => chooseMode(m.value)}
              className="mt-1 h-4 w-4"
            />
            <span>
              <span className="font-medium">{m.label}</span>
              <span className="block text-sm text-gray-600">{m.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {mode === 'PROGRAMMES' && (
        <fieldset className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <legend className="sr-only">Programmes</legend>
          <p className="text-sm font-medium" aria-hidden="true">Programmes</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {PROGRAMMES.map((p) => {
              const checked = programmes.includes(p.value);
              const onlyOne = checked && programmes.length === 1;
              return (
                <label key={p.value} className={card(checked)}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={onlyOne}
                    onChange={() => toggleProgramme(p.value)}
                    className="mt-1 h-4 w-4"
                  />
                  <span>
                    <span className="font-medium">{p.label}</span>
                    <span className="block text-sm text-gray-600">{PROGRAMME_HINTS[p.value]}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-gray-600">Tick one or more. At least one stays ticked.</p>
        </fieldset>
      )}

      {mode !== 'PRIVATE' && (
        <div className="space-y-1">
          <label htmlFor={`${id}-year`} className="block text-sm font-medium">Year of study</label>
          <select
            id={`${id}-year`}
            value={yearOfStudy ?? ''}
            onChange={(e) => chooseYear(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 sm:w-56"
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
