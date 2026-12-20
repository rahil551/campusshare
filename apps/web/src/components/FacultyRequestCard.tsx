import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyRoleRequest, submitFacultyRequest } from '../api/roles';

const MAX_BYTES = 2 * 1024 * 1024;

// Shown on the Profile page to student accounts: "Are you faculty?"
export default function FacultyRequestCard() {
  const queryClient = useQueryClient();
  const mine = useQuery({ queryKey: ['role-request'], queryFn: getMyRoleRequest });

  const [open, setOpen] = useState(false);
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [idCard, setIdCard] = useState<File | null>(null);
  const [error, setError] = useState('');

  const submit = useMutation({
    mutationFn: submitFacultyRequest,
    onSuccess: () => {
      setOpen(false);
      setIdCard(null);
      return queryClient.invalidateQueries({ queryKey: ['role-request'] });
    },
    onError: (e: Error) => setError(e.message),
  });

  function send() {
    setError('');
    if (designation.trim().length < 2) return setError('Enter your designation, e.g. Assistant Professor.');
    if (department.trim().length < 2) return setError('Enter your department.');
    if (!idCard) return setError('Attach a photo of your staff ID card.');
    if (!['image/jpeg', 'image/png'].includes(idCard.type)) return setError('The ID card must be a JPEG or PNG image.');
    if (idCard.size > MAX_BYTES) return setError('The image must be smaller than 2 MB.');
    submit.mutate({ designation, department, idCard });
  }

  if (mine.isLoading) return null;
  const request = mine.data ?? null;

  return (
    <section className="rounded-3xl border-2 border-black p-6 sm:p-8" aria-labelledby="faculty-heading">
      <h2 id="faculty-heading" className="text-xl font-extrabold">Are you faculty?</h2>

      {request?.status === 'PENDING' && (
        <p className="mt-2 text-sm">
          Your request is waiting for a college admin to review it. We'll switch your account to faculty once
          it's approved.
        </p>
      )}

      {request?.status === 'APPROVED' && (
        <p className="mt-2 text-sm">
          Approved. Your faculty access starts within 15 minutes, or straight away if you sign out and back in.
        </p>
      )}

      {request?.status === 'REJECTED' && !open && (
        <p className="mt-2 text-sm">
          Your last request wasn't approved{request.reviewNote ? `: ${request.reviewNote}` : '.'} You can send a
          new one.
        </p>
      )}

      {request?.status !== 'PENDING' && request?.status !== 'APPROVED' && !open && (
        <>
          <p className="mt-2 text-sm">
            Faculty can post announcements and official calendar events. Send a photo of your staff ID card and a
            college admin will check it. The photo is deleted once it's been reviewed.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-4 rounded-full border-2 border-black px-5 py-2 font-bold"
          >
            Request faculty access
          </button>
        </>
      )}

      {open && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-bold">
              <span>Designation</span>
              <input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                maxLength={80}
                placeholder="Assistant Professor"
                className="w-full rounded-2xl border-2 border-black px-4 py-3 font-normal"
              />
            </label>
            <label className="space-y-1.5 text-sm font-bold">
              <span>Department</span>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={80}
                placeholder="Computer Science"
                className="w-full rounded-2xl border-2 border-black px-4 py-3 font-normal"
              />
            </label>
          </div>
          <label className="block space-y-1.5 text-sm font-bold">
            <span>Staff ID card (JPEG or PNG, under 2 MB)</span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => setIdCard(e.target.files?.[0] ?? null)}
              className="block w-full text-sm font-normal"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-bold text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={send}
              disabled={submit.isPending}
              className="rounded-full bg-black px-5 py-2 font-bold text-white disabled:opacity-60"
            >
              {submit.isPending ? 'Sending…' : 'Send request'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-5 py-2 font-bold">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
