// Faculty access requests. A student uploads a staff ID; a college admin approves or rejects it.

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type RoleRequest = {
  id: string;
  designation: string;
  department: string;
  status: RequestStatus;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type AdminRoleRequest = RoleRequest & { email: string };

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { credentials: 'same-origin', ...init });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const m = data?.message;
    throw new Error(
      typeof m === 'string'
        ? m
        : Array.isArray(m)
          ? m.join(', ')
          : res.status === 413
            ? 'The image must be smaller than 2 MB.'
            : res.status === 403
              ? 'Only college admins can do this.'
              : 'Something went wrong. Please try again.',
    );
  }
  return data as T;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export async function getMyRoleRequest(): Promise<RoleRequest | null> {
  return (await call<{ request: RoleRequest | null }>('/api/role-requests/mine')).request;
}

export function submitFacultyRequest(input: { designation: string; department: string; idCard: File }) {
  const form = new FormData();
  form.append('designation', input.designation.trim());
  form.append('department', input.department.trim());
  form.append('idCard', input.idCard);
  return call<RoleRequest>('/api/role-requests', { method: 'POST', body: form });
}

export function listRoleRequests(status: RequestStatus = 'PENDING') {
  return call<AdminRoleRequest[]>(`/api/admin/role-requests?status=${status}`);
}

export async function getRoleRequestImage(id: string): Promise<string> {
  const { contentType, data } = await call<{ contentType: string; data: string }>(
    `/api/admin/role-requests/${id}/image`,
  );
  return `data:${contentType};base64,${data}`;
}

export function reviewRoleRequest(id: string, approve: boolean, note?: string) {
  return call<void>(`/api/admin/role-requests/${id}/${approve ? 'approve' : 'reject'}`, json({ note }));
}
