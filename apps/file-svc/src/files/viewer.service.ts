import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthUser } from '../auth/jwt.guard.js';
import type { Programme } from './files.schema.js';

// What decides which shared files someone sees.
export type Viewer = {
  teacher: boolean; // faculty, staff or admin: sees every public and faculty-only file
  programme: Programme | null; // students only, from their profile
  year: number | null; // year of study (semester 1-2 = 1st year, ...)
};

const TTL_MS = 60_000;
const MAX_ENTRIES = 5_000;

// Reads the student's programme and semester from user-svc, with their own token,
// so the values come from their verified profile and never from the browser.
@Injectable()
export class ViewerService {
  private readonly log = new Logger(ViewerService.name);
  private readonly cache = new Map<string, { at: number; viewer: Viewer }>();
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get<string>('USER_SVC_URL') ?? 'http://localhost:3002';
  }

  async get(user: AuthUser): Promise<Viewer> {
    if (user.role !== 'STUDENT') return { teacher: true, programme: null, year: null };

    const hit = this.cache.get(user.userId);
    if (hit && Date.now() - hit.at < TTL_MS) return hit.viewer;

    let viewer: Viewer = { teacher: false, programme: null, year: null };
    try {
      const res = await fetch(`${this.baseUrl}/profiles/me`, {
        headers: { authorization: `Bearer ${user.token}` },
        signal: AbortSignal.timeout(3_000),
      });
      if (res.ok) {
        const p = (await res.json()) as { programme?: string | null; semester?: number | null };
        const programme = p.programme === 'BTECH' || p.programme === 'MTECH' || p.programme === 'PHD' ? p.programme : null;
        const year = typeof p.semester === 'number' && p.semester > 0 ? Math.ceil(p.semester / 2) : null;
        viewer = { teacher: false, programme, year };
      } else {
        this.log.warn(`user-svc answered ${res.status}; showing only files open to everyone`);
      }
    } catch {
      // Fail safe: with no programme or year, only unrestricted files are shown.
      this.log.warn('user-svc unreachable; showing only files open to everyone');
    }

    if (this.cache.size >= MAX_ENTRIES) this.cache.clear();
    this.cache.set(user.userId, { at: Date.now(), viewer });
    return viewer;
  }
}
