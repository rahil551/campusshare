// Real calls to the BFF for files.

export type FileType = 'NOTES' | 'PAST_PAPER';
export type Visibility = 'PRIVATE' | 'FACULTY' | 'PUBLIC';
export type LiveProgramme = 'BTECH' | 'MTECH' | 'PHD';

export type LiveFile = {
  ownerId: string;
  id: string;
  title: string;
  subject: string;
  courseCode: string;
  university: string;
  year: number;
  type: FileType;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  visibility: Visibility;
  audienceProgrammes: LiveProgramme[];
  audienceYear: number | null;
  status: 'PENDING' | 'READY';
  createdAt: string;
};

export type CrunchFile = LiveFile & { downloads: number };

export type UploadFields = {
  title: string;
  subject: string;
  courseCode: string;
  university: string;
  year: number;
  type: FileType;
  visibility: Visibility;
  audienceProgrammes: LiveProgramme[];
  audienceYear: number | null;
};

export const ALLOWED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];
export const MAX_BYTES = 52_428_800; // 50 MB

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
  });

  if (res.status === 401) {
    window.location.assign('/login');
    throw new ApiError(401, 'Please sign in again.');
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const m = data?.message;
    const message =
      typeof m === 'string'
        ? m
        : Array.isArray(m)
          ? m.join(', ')
          : res.status === 404
            ? 'File not found.'
            : res.status === 429
              ? 'Too many uploads. Please wait and try again.'
              : 'Something went wrong. Please try again.';
    throw new ApiError(res.status, message);
  }
  return data as T;
}

function query(params: Record<string, string | number | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== '') p.set(k, String(v).trim());
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

function putWithProgress(url: string, file: File, onProgress?: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type); // must match the mimeType sent in step 1
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new ApiError(xhr.status, `Upload failed (${xhr.status}). Please try again.`));
    xhr.onerror = () => reject(new ApiError(0, 'Upload failed. Check your connection and try again.'));
    xhr.send(file); // the raw file, not FormData
  });
}

export const liveFiles = {
  mine: () => request<LiveFile[]>('/api/files/mine'),

  publicList: (filters: { courseCode?: string; subject?: string; year?: number; type?: FileType } = {}) =>
    request<LiveFile[]>(`/api/files/public${query(filters)}`),

  crunch: (courseCode?: string) => request<CrunchFile[]>(`/api/files/crunch${query({ courseCode })}`),

  get: (id: string) => request<LiveFile>(`/api/files/${encodeURIComponent(id)}`),

  update: (
    id: string,
    changes: Partial<Pick<LiveFile, 'title' | 'subject' | 'courseCode' | 'year' | 'type' | 'visibility' | 'audienceProgrammes' | 'audienceYear'>>,
  ) =>
    request<LiveFile>(`/api/files/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(changes),
    }),

  remove: (id: string) => request<void>(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  async downloadUrl(id: string): Promise<string> {
    const { url } = await request<{ url: string }>(`/api/files/${encodeURIComponent(id)}/download`);
    return url;
  },

  async upload(fields: UploadFields, file: File, onProgress?: (percent: number) => void): Promise<LiveFile> {
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new ApiError(400, 'Only PDF, PNG, JPEG, DOCX or PPTX files can be uploaded.');
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      throw new ApiError(400, 'Files must be smaller than 50 MB.');
    }
    // 1. Create the record and get a signed upload link
    const { id, uploadUrl } = await request<{ id: string; uploadUrl: string }>('/api/files', {
      method: 'POST',
      body: JSON.stringify({
        ...fields,
        originalName: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
      }),
    });
    // 2. Send the bytes straight to storage
    await putWithProgress(uploadUrl, file, onProgress);
    // 3. Mark it finished (PENDING -> READY)
    return request<LiveFile>(`/api/files/${id}/complete`, { method: 'POST' });
  },
};
