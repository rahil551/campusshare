import { useId } from 'react';
import type { ComponentType } from 'react';
import { PROGRAMMES } from '../constants';
import { useCollegeName } from '../college';
import { describeAccess, EVERYONE, maxYearOfStudy, ordinal, programmeYear, sortProgrammes } from '../audience';
import type { Access, Programme } from '../types';
import { ui } from '../ui';
import Select from './Select';
import { CapIcon, CheckIcon, EyeIcon, LockIcon, UsersIcon } from './icons';

type Mode = 'PRIVATE' | 'ALL' | 'PROGRAMMES';

function modes(collegeName: string): { value: Mode; label: string; hint: string; Icon: ComponentType<{ className?: string }> }[] {
  return [
    { value: 'PRIVATE', label: 'Only me', hint: 'Private. Nobody else can find or open it.', Icon: LockIcon },
    { value: 'ALL', label: 'All students', hint: `Everyone at ${collegeName}.`, Icon: UsersIcon },
    { value: 'PROGRAMMES', label: 'Selected programmes', hint: 'Choose a different year for each programme.', Icon: CapIcon },
  ];
}

function modeOf({ visibility, audience }: Access): Mode {
  if (visibility === 'PRIVATE') return 'PRIVATE';
  return audience.programmes.length ? 'PROGRAMMES' : 'ALL';
}

export default function AudiencePicker({
  value,
  onChange,
  hideLegend = false,
}: {
  value: Access;
  onChange: (next: Access) => void;
  // When the surrounding section already shows "Who can see it?" as a heading.
  hideLegend?: boolean;
}) {
  const id = useId();
  const collegeName = useCollegeName();
  const mode = modeOf(value);
  const { programmes, yearOfStudy } = value.audience;

  function chooseMode(next: Mode) {
    if (next === 'PROGRAMMES') {
      const first = PROGRAMMES.find((p) => p.years >= (yearOfStudy ?? 1)) ?? PROGRAMMES[0];
      onChange({ visibility: 'PUBLIC', audience: { programmes: [first.value], yearOfStudy } });
      return;
    }
    onChange({ visibility: next === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC', audience: EVERYONE });
  }

  function updateProgrammes(next: Programme[], changed?: Programme, year: number | null = null) {
    if (!next.length) return;
    const yearsByProgramme = Object.fromEntries(next.map((p) => [
      p, p === changed ? year : programmeYear(value.audience, p),
    ]));
    onChange({ visibility: 'PUBLIC', audience: { programmes: next, yearOfStudy: null, yearsByProgramme } });
  }

  function toggleProgramme(programme: Programme) {
    if (programmes.includes(programme)) {
      updateProgrammes(programmes.filter((p) => p !== programme));
    } else {
      updateProgrammes(sortProgrammes([...programmes, programme]), programme);
    }
  }

  return (
    <fieldset className="space-y-4">
      <legend className={hideLegend ? 'sr-only' : `mb-3 ${ui.label}`}>Who can see it?</legend>

      <div className="grid gap-3 sm:grid-cols-3">
        {modes(collegeName).map(({ value: v, label, hint, Icon }) => {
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
          <p className={`mt-2 ${ui.hint}`}>Select one or more programmes, then choose each year below.</p>
        </fieldset>
      )}

      {mode !== 'PRIVATE' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(mode === 'ALL' ? [null] : sortProgrammes(programmes)).map((programme) => {
            const config = PROGRAMMES.find((p) => p.value === programme);
            const fieldId = `${id}-year-${programme ?? 'all'}`;
            const year = programme ? programmeYear(value.audience, programme) : yearOfStudy;
            return (
              <div key={fieldId} className="space-y-1.5">
                <label htmlFor={fieldId} className={ui.label}>
                  {config ? `${config.label} year of study` : 'Year of study'}
                </label>
                <Select
                  id={fieldId}
                  value={year ?? ''}
                  onChange={(e) => {
                    const next = e.target.value ? Number(e.target.value) : null;
                    if (programme) updateProgrammes(programmes, programme, next);
                    else onChange({ visibility: 'PUBLIC', audience: { programmes: [], yearOfStudy: next } });
                  }}
                >
                  <option value="">All years</option>
                  {Array.from({ length: config?.years ?? maxYearOfStudy([]) }, (_, i) => (
                    <option key={i} value={i + 1}>{ordinal(i + 1)} year</option>
                  ))}
                </Select>
              </div>
            );
          })}
        </div>
      )}

      <p
        className="inline-flex items-center gap-2 rounded-2xl border-[1.5px] border-ink bg-white px-4 py-2 text-sm"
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
