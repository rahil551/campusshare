import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMe, signOut, updateMe } from '../api/me';
import LoadError from '../components/LoadError';
import Avatar from '../components/Avatar';
import Select from '../components/Select';
import { AlertIcon, CapIcon, LogOutIcon } from '../components/icons';
import { PROGRAMMES } from '../constants';
import { ordinal, programmeLabel, yearOfStudy } from '../audience';
import type { Profile as ProfileData, Programme } from '../types';
import { useToast } from '../toast';
import { LIVE } from '../api/mode';
import { ui } from '../ui';
import FacultyRequestCard from '../components/FacultyRequestCard';

const COURSE_CODE = /^[A-Z]{2,4}\d{3}$/;
const MAX_COURSES = 10;

// Semesters to offer: the programme's length, or the longest programme while none is picked.
function semestersFor(programme: Programme | ''): number[] {
  const years =
    PROGRAMMES.find((p) => p.value === programme)?.years ?? Math.max(...PROGRAMMES.map((p) => p.years));
  return Array.from({ length: years * 2 }, (_, i) => i + 1);
}

// "CS301, cs302  CS303" -> ["CS301", "CS302", "CS303"]
function parseCourses(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map((c) => c.trim().toUpperCase()).filter(Boolean))];
}

export default function Profile() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['me'], queryFn: getMe });

  if (isPending) {
    return (
      <div
        className="mx-auto h-96 max-w-3xl rounded-[28px] bg-mist motion-safe:animate-pulse"
        aria-busy="true"
        aria-label="Loading profile"
      />
    );
  }
  if (isError || !data) return <LoadError onRetry={() => refetch()} />;

  return <ProfileForm key={data.id} profile={data} />;
}

function ProfileForm({ profile }: { profile: ProfileData }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const student = profile.role === 'STUDENT';

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [department, setDepartment] = useState(profile.department);
  // Students
  const [programme, setProgramme] = useState<Programme | ''>(profile.programme ?? '');
  const [semester, setSemester] = useState(profile.semester ? String(profile.semester) : '');
  // Faculty, staff and admins
  const [designation, setDesignation] = useState(profile.designation ?? '');
  const [coursesText, setCoursesText] = useState((profile.courses ?? []).join(', '));
  const [nameError, setNameError] = useState('');
  const [coursesError, setCoursesError] = useState('');

  const save = useMutation({
    mutationFn: updateMe,
    onSuccess: (p) => {
      queryClient.setQueryData(['me'], p);
      toast('Profile saved.');
      // Programme and year decide which files you can see, so reload the lists.
      return queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  // Like the sign-in guide: forget everything and go to /login even if the request fails.
  const leave = useMutation({
    mutationFn: signOut,
    onSettled: () => {
      queryClient.clear();
      toast('Signed out.', 'info');
      navigate('/login', { replace: true });
    },
  });

  function submit() {
    let ok = true;
    if (displayName.trim().length < 2) {
      setNameError('Enter a name of at least 2 characters.');
      ok = false;
    } else setNameError('');

    const courses = parseCourses(coursesText);
    if (!student) {
      const bad = courses.find((c) => !COURSE_CODE.test(c));
      if (bad) {
        setCoursesError(`"${bad}" doesn't look like a course code. Use codes like CS301.`);
        ok = false;
      } else if (courses.length > MAX_COURSES) {
        setCoursesError(`Add at most ${MAX_COURSES} courses.`);
        ok = false;
      } else setCoursesError('');
    }
    if (!ok) return;

    save.mutate(
      student
        ? {
            displayName: displayName.trim(),
            department: department.trim(),
            programme: programme || null,
            semester: semester ? Number(semester) : null,
          }
        : {
            displayName: displayName.trim(),
            department: department.trim(),
            programme: null,
            semester: null,
            designation: designation.trim() || null,
            courses,
          },
    );
  }

  const role = profile.role.charAt(0) + profile.role.slice(1).toLowerCase();
  const subtitle = student
    ? profile.programme && profile.semester
      ? `${programmeLabel(profile.programme)} · ${ordinal(yearOfStudy(profile.semester))} year`
      : 'Programme not set'
    : [profile.designation, profile.department].filter(Boolean).join(' · ') || 'Designation not set';

  return (
    <div className="mx-auto max-w-3xl">
      <section
        aria-labelledby="profile-name"
        className="overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-white"
      >
        <div className="flex flex-wrap items-center gap-5 bg-ink p-6 text-white sm:p-8">
          <Avatar name={profile.displayName} size="lg" />
          <div className="min-w-0">
            <h1 id="profile-name" className="text-[30px] leading-tight font-extrabold tracking-tight break-words">
              {profile.displayName}
            </h1>
            <p className="break-words text-white/75">{profile.college.name}</p>
            <p className="break-words text-white/75">{profile.email}</p>
            <p className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-white px-3 py-1 text-ink">{role}</span>
              <span className="rounded-full bg-emerald px-3 py-1 text-emerald-ink">{subtitle}</span>
            </p>
          </div>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="p-6 sm:p-8"
        >
          <h2 className="text-lg font-extrabold">Your details</h2>
          <fieldset disabled={save.isPending} className="mt-5 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="displayName" className={ui.label}>Display name</label>
                <input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={60}
                  aria-invalid={!!nameError}
                  aria-describedby="displayName-error"
                  className={ui.input}
                />
                {nameError && (
                  <p id="displayName-error" className={ui.error}>{nameError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="department" className={ui.label}>Department</label>
                <input
                  id="department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  maxLength={80}
                  placeholder={student ? 'e.g. CSE' : 'e.g. Computer Science and Engineering'}
                  className={ui.input}
                />
              </div>

              {student ? (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="programme" className={ui.label}>Programme</label>
                    <Select
                      id="programme"
                      value={programme}
                      onChange={(e) => {
                        const next = e.target.value as Programme | '';
                        setProgramme(next);
                        // M.Tech has 4 semesters: don't keep semester 7 from B.Tech.
                        const max = semestersFor(next).length;
                        if (Number(semester) > max) setSemester(String(max));
                      }}
                    >
                      {!programme && <option value="">Choose…</option>}
                      {PROGRAMMES.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="semester" className={ui.label}>Semester</label>
                    <Select
                      id="semester"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      aria-describedby="semester-help"
                    >
                      {!semester && <option value="">Choose…</option>}
                      {semestersFor(programme).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                    <p id="semester-help" className={ui.hint}>
                      {semester ? `That's ${ordinal(yearOfStudy(Number(semester)))} year` : 'Pick your current semester'}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="designation" className={ui.label}>Designation</label>
                    <input
                      id="designation"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      maxLength={80}
                      placeholder="e.g. Assistant Professor"
                      className={ui.input}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="courses" className={ui.label}>Courses you teach</label>
                    <input
                      id="courses"
                      value={coursesText}
                      onChange={(e) => {
                        setCoursesText(e.target.value.toUpperCase());
                        setCoursesError('');
                      }}
                      placeholder="CS301, CS302"
                      autoCapitalize="characters"
                      aria-invalid={!!coursesError}
                      aria-describedby="courses-help"
                      className={ui.input}
                    />
                    {coursesError ? (
                      <p id="courses-help" className={ui.error}>{coursesError}</p>
                    ) : (
                      <p id="courses-help" className={ui.hint}>Separate with commas. Up to {MAX_COURSES}.</p>
                    )}
                  </div>
                </>
              )}
            </div>

            <p className="flex items-start gap-3 rounded-[20px] bg-mist p-4 text-sm">
              <CapIcon className="mt-px h-5 w-5 shrink-0" />
              {student
                ? 'Your programme and year decide which shared files you see. Some files are only for, say, 2nd-year B.Tech students.'
                : 'Students see your name, designation and department next to your announcements, events and files.'}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button type="submit" className={ui.primary}>
                {save.isPending ? 'Saving…' : 'Save changes'}
              </button>
              {save.isError && (
                <p role="alert" className={`flex items-center gap-2 ${ui.error}`}>
                  <AlertIcon className="h-4 w-4" />
                  {save.error instanceof Error && save.error.message ? save.error.message : "Couldn't save. Try again."}
                </p>
              )}
            </div>
            {LIVE && (
              <p className={ui.hint}>
                These details are saved to your CampusShare account. Your account itself comes from your
                college sign-in.
              </p>
            )}
          </fieldset>
        </form>
      </section>

      {student && (
        <div className="mt-6">
          <FacultyRequestCard />
        </div>
      )}

      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-[1.5px] border-ink p-5">
        <div>
          <h2 className="font-extrabold">Sign out</h2>
          <p className={ui.hint}>Sign out of CampusShare on this device.</p>
        </div>
        <button
          type="button"
          onClick={() => leave.mutate()}
          disabled={leave.isPending}
          className={ui.outline}
        >
          <LogOutIcon className="h-5 w-5" />
          {leave.isPending ? 'Signing out…' : 'Sign out'}
        </button>
      </section>
    </div>
  );
}
