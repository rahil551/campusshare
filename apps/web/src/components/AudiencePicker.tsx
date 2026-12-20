import { useId } from 'react';
import type { ComponentType } from 'react';
import { PROGRAMMES } from '../constants';
import { useCollegeName } from '../college';
import { describeAccess, EVERYONE, maxYearOfStudy, ordinal, sortProgrammes } from '../audience';
import type { Access, Programme } from '../types';
import { ui } from '../ui';
import Select from './Select';
import { CapIcon, CheckIcon, EyeIcon, LockIcon, UsersIcon } from './icons';

type Mode = 'PRIVATE' | 'FACULTY' | 'ALL' | 'PROGRAMMES';

type ModeOption = { value: Mode; label: string; hint: string; Icon: ComponentType<{ className?: string }> };

function modes(collegeName: string, allowFaculty: boolean): ModeOption[] {
  return [
    { value: 'PRIVATE', label: 'Only me', hint: 'Private. Nobody else can find or open it.', Icon: LockIcon },
    ...(allowFaculty
      ? [{ value: 'FACULTY' as const, label: 'Faculty only', hint: `Faculty and staff at ${collegeName}. Students can't see it.`, Icon: LockIcon }]
      : []),
    { value: 'ALL', label: 'All students', hint: `Everyone at ${collegeName}.`, Icon: UsersIcon },
    { value: 'PROGRAMMES', label: 'Selected programmes', hint: 'B.Tech, M.Tech, PhD, or any mix.', Icon: CapIcon },
  ];
}

function modeOf({ visibility, audience }: Access): Mode {
  if (visibility === 'PRIVATE') return 'PRIVATE';
  if (visibility === 'FACULTY') return 'FACULTY';
  return audience.programmes.length ? 'PROGRAMMES' : 'ALL';
}

// Keep the chosen year only if one of the programmes has it (M.Tech has no 3rd year).
function fitYear(year: number | null, programmes: Programme[]): number | null {
  return year !== null && year <= maxYearOfStudy(programmes) ? year : null;
}

export default function AudiencePicker({
  value,
  onChange,
  hideLegend = false,
  allowFaculty = false,
}: {
  value: Access;
  onChange: (next: Access) => void;
  // When the surrounding section already shows "Who can see it?" as a heading.
  hideLegend?: boolean;
  // Faculty, staff and admins can also share with "faculty only".
  allowFaculty?: boolean;
}) {
  const id = useId();
  const collegeName = useCollegeName();
  const mode = modeOf(value);
  const options = modes(collegeName, allowFaculty);
  const { programmes, yearOfStudy } = value.audience;
  const maxYear = maxYearOfStudy(programmes);

  function chooseMode(next: Mode) {
    if (next === 'PRIVATE' || next === 'FACULTY') {
      onChange({ visibility: next, audience: EVERYONE });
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
    <fieldset className="space-y-4">
      <legend className={hideLegend ? 'sr-only' : `mb-3 ${ui.label}`}>Who can see it?</legend>

      <div className={`grid gap-3 ${options.length === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-3'}`}>
        {options.map(({ value: v, label, hint, Icon }) => {
          const selected = mode === v;
          return (
            <label
              key={v}
              className={`relative flex cursor-pointer flex-col gap-2 rounded-[20px] border-[1.5px] border-ink p-4 transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink ${
                selected ? 'bg-mint' : 'bg-white hover:bg-mist'
              }`}
            >
              <input
                type="radio"
                name={`${id}-mode`}
                value={v}
                checked={selected}
                onChange={() => chooseMode(v)}
                className="absolute top-4 right-4 h-5 w-5"
              />
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-ink ${
                  selected ? 'bg-ink text-white' : 'bg-white text-ink'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="font-extrabold">{label}</span>
              <span className="text-sm leading-snug text-muted">{hint}</span>
            </label>
          );
        })}
      </div>

      {mode === 'PROGRAMMES' && (
        <fieldset>
          <legend className={`mb-2 ${ui.label}`}>Programmes</legend>
          <div className="flex flex-wrap gap-2">
            {PROGRAMMES.map((p) => {
              const checked = programmes.includes(p.value);
              const onlyOne = checked && programmes.length === 1;
              return (
                <label
                  key={p.value}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink px-4 font-bold transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink has-[input:disabled]:cursor-default ${
                    checked ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-mist'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={onlyOne}
                    onChange={() => toggleProgramme(p.value)}
                    className="sr-only"
                  />
                  {checked ? <CheckIcon className="h-4 w-4" /> : <span className="h-4 w-4" aria-hidden="true" />}
                  {p.label}
                </label>
              );
            })}
          </div>
          <p className={`mt-2 ${ui.hint}`}>Tick one or more. At least one stays ticked.</p>
        </fieldset>
      )}

      {(mode === 'ALL' || mode === 'PROGRAMMES') && (
        <div className="space-y-1.5">
          <label htmlFor={`${id}-year`} className={ui.label}>Year of study</label>
          <Select
            id={`${id}-year`}
            value={yearOfStudy ?? ''}
            onChange={(e) => chooseYear(e.target.value)}
            className="sm:w-60"
          >
            <option value="">All years</option>
            {Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => (
              <option key={y} value={y}>{ordinal(y)} year</option>
            ))}
          </Select>
        </div>
      )}

      <p
        className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-white px-4 py-2 text-sm"
        aria-live="polite"
      >
        <EyeIcon className="h-4 w-4 shrink-0" />
        <span>
          Visible to: <span className="font-extrabold">{describeAccess(value, collegeName)}</span>
        </span>
      </p>
    </fieldset>
  );
}
