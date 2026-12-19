import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ValkeyService } from '../valkey/valkey.service.js';

@Injectable()
export class RateLimitService {
  constructor(private readonly valkey: ValkeyService) {}

  /** Allow `limit` hits per `windowSec` for this key, then answer 429. */
  async hit(key: string, limit: number, windowSec: number): Promise<void> {
    const k = `rl:${key}`;
    await this.valkey.set(k, 0, 'EX', windowSec, 'NX'); // start the window once, always with an expiry
    const count = await this.valkey.incr(k);
    if (count > limit) {
      throw new HttpException('Too many requests. Please wait a bit and try again.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}