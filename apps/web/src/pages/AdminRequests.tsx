import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRoleRequestImage, listRoleRequests, reviewRoleRequest, type AdminRoleRequest } from '../api/roles';

// College admins: review faculty access requests.
export default function AdminRequests() {
  const requests = useQuery({ queryKey: ['admin-role-requests'], queryFn: () => listRoleRequests('PENDING') });

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Faculty requests</h1>
      {requests.isLoading && <p>Loading…</p>}
      {requests.isError && <p role="alert">{(requests.error as Error).message}</p>}
      {requests.data?.length === 0 && <p>No requests waiting for review.</p>}
      {requests.data?.map((r) => <RequestCard key={r.id} request={r} />)}
    </main>
  );
}

function RequestCard({ request }: { request: AdminRoleRequest }) {
  const queryClient = useQueryClient();
  const [image, setImage] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const showImage = useMutation({
    mutationFn: () => getRoleRequestImage(request.id),
    onSuccess: setImage,
    onError: (e: Error) => setError(e.message),
  });

  const review = useMutation({
    mutationFn: (approve: boolean) => reviewRoleRequest(request.id, approve, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-role-requests'] }),
    onError: (e: Error) => setError(e.message),
  });

  return (
    <article className="space-y-4 rounded-3xl border-2 border-black p-6">
      <div>
        <p className="font-extrabold break-words">{request.email}</p>
        <p className="text-sm">
          {request.designation} · {request.department}
        </p>
        <p className="text-xs text-black/60">Sent {new Date(request.createdAt).toLocaleString()}</p>
      </div>

      {image ? (
        <img src={image} alt={`Staff ID card sent by ${request.email}`} className="max-h-80 rounded-2xl border" />
      ) : (
        <button
          type="button"
          onClick={() => showImage.mutate()}
          disabled={showImage.isPending}
          className="rounded-full border-2 border-black px-4 py-2 text-sm font-bold"
        >
          {showImage.isPending ? 'Loading…' : 'Show ID card'}
        </button>
      )}

      <label className="block space-y-1.5 text-sm font-bold">
        <span>Note to the user (optional, shown if rejected)</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          className="w-full rounded-2xl border-2 border-black px-4 py-2 font-normal"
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
          onClick={() => review.mutate(true)}
          disabled={review.isPending}
          className="rounded-full bg-black px-5 py-2 font-bold text-white disabled:opacity-60"
        >
          Approve as faculty
        </button>
        <button
          type="button"
          onClick={() => review.mutate(false)}
          disabled={review.isPending}
          className="rounded-full border-2 border-black px-5 py-2 font-bold disabled:opacity-60"
        >
          Reject
        </button>
      </div>
    </article>
  );
}
