import type { ServiceClient } from '../common/service-client.js';

type WithAuthor = { author: { id: string } };

// Adds author.name to every item, from one user-svc call. Unknown authors get a fallback.
export async function withNames<T extends WithAuthor>(
  users: ServiceClient,
  sid: string,
  items: T[],
): Promise<(T & { author: T['author'] & { name: string } })[]> {
  const ids = [...new Set(items.map((i) => i.author.id))];
  let names = new Map<string, string>();
  if (ids.length > 0) {
    try {
      const rows = await users.call<{ id: string; name: string }[]>(sid, 'POST', '/profiles/batch', { ids });
      names = new Map(rows.map((r) => [r.id, r.name]));
    } catch {
      // Names are nice to have: never fail the page because user-svc is down.
    }
  }
  return items.map((i) => ({ ...i, author: { ...i.author, name: names.get(i.author.id) ?? 'A member' } }));
}
