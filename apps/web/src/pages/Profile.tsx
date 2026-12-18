import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMe, signOut, updateMe } from '../api/me';
import LoadError from '../components/LoadError';
import type { Profile as ProfileData } from '../types';

const input = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2 aria-[invalid=true]:border-red-600';
const SEMESTERS = Array.from({ length: 10 }, (_, i) => i + 1);

export default function Profile() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['me'], queryFn: getMe });

  if (isPending) {
    return (
      <div
        className="h-72 max-w-xl rounded-lg bg-gray-200 motion-safe:animate-pulse"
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
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [department, setDepartment] = useState(profile.department);
  const [semester, setSemester] = useState(String(profile.semester));
  const [nameError, setNameError] = useState('');
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: updateMe,
    onSuccess: (p) => {
      queryClient.setQueryData(['me'], p);
      setSaved(true);
    },
  });

  const leave = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.clear();
      navigate('/login');
    },
  });

  function submit() {
    setSaved(false);
    if (displayName.trim().length < 2) {
      setNameError('Enter a name of at least 2 characters.');
      return;
    }
    setNameError('');
    save.mutate({
      displayName: displayName.trim(),
      department: department.trim(),
      semester: Number(semester),
    });
  }

  const role = profile.role.charAt(0) + profile.role.slice(1).toLowerCase();

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold">Profile</h1>

      <dl className="mt-4 grid gap-3 rounded-lg border border-gray-200 bg-white p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-600">College email</dt>
          <dd className="font-medium break-words">{profile.email}</dd>
        </div>
        <div>
          <dt className="text-gray-600">Role</dt>
          <dd className="font-medium">{role}</dd>
        </div>
      </dl>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-6"
      >
        <fieldset disabled={save.isPending} className="space-y-5">
          <div className="space-y-1">
            <label htmlFor="displayName" className="block text-sm font-medium">Display name</label>
            <input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={60}
              aria-invalid={!!nameError}
              aria-describedby="displayName-error"
              className={input}
            />
            {nameError && (
              <p id="displayName-error" className="text-sm text-red-700">{nameError}</p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="department" className="block text-sm font-medium">Department</label>
              <input
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={80}
                className={input}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="semester" className="block text-sm font-medium">Semester</label>
              <select id="semester" value={semester} onChange={(e) => setSemester(e.target.value)} className={input}>
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-md bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {save.isPending ? 'Savingâ€¦' : 'Save'}
            </button>
            {saved && (
              <p role="status" className="text-sm text-green-800">Saved.</p>
            )}
            {save.isError && (
              <p role="alert" className="text-sm text-red-700">Couldn't save. Try again.</p>
            )}
          </div>
        </fieldset>
      </form>

      <div className="mt-10 border-t border-gray-200 pt-6">
        <button
          type="button"
          onClick={() => leave.mutate()}
          disabled={leave.isPending}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-60"
        >
          {leave.isPending ? 'Signing outâ€¦' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}
