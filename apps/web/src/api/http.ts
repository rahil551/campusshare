// The one way the app calls the BFF (from the team's "Frontend sign-in guide").
// - Relative URLs only (/api/..., /auth/...): Vite proxies them to the BFF in development,
//   and in production the app and the BFF share one domain.
// - The session is the HttpOnly cookie cs_sid, sent automatically. The app never sees,
//   stores or sends a token, and never adds an Authorization header.
import { UnauthorizedError } from './errors';

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...init.headers },
  });

  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`Request to ${path} failed: ${res.status}`);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
