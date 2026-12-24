import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@telink/core';
import {
  LOCKOUT_MAX_ATTEMPTS,
  LOCKOUT_WINDOW_SEC,
} from './auth.constants';

export interface LockStatus {
  locked: boolean;
  retryAfterSec?: number;
}

export interface FailureResult {
  locked: boolean;
  attempts: number;
}

@Injectable()
export class LockoutService {
  private readonly logger = new Logger(LockoutService.name);

  constructor(private readonly redis: RedisService) {}

  private key(kind: 'failed' | 'locked', scope: string, id: string) {
    return `lockout:${kind}:${scope}:${id.toLowerCase()}`;
  }

  // Two buckets: the typed identifier AND the resolved account.
  // Without the account bucket, email / phone / username each get
  // their own 5-attempt allowance against the same user.
  private buckets(identifier: string, userId?: string | null) {
    const list = [{ scope: 'id', id: identifier.trim().toLowerCase() }];
    if (userId) list.push({ scope: 'u', id: userId });
    return list;
  }

  private lockTtl(): number {
    return Number(process.env.LOCKOUT_DURATION_SEC ?? 15 * 60);
  }

  async isLocked(
    identifier: string,
    userId?: string | null,
  ): Promise<LockStatus> {
    try {
      const ttls = await Promise.all(
        this.buckets(identifier, userId).map((b) =>
          this.redis.client.ttl(this.key('locked', b.scope, b.id)),
        ),
      );
      const max = Math.max(0, ...ttls);
      return max > 0 ? { locked: true, retryAfterSec: max } : { locked: false };
    } catch (e) {
      this.logger.warn(`lockout.isLocked failed open: ${(e as Error).message}`);
      return { locked: false };
    }
  }

  async recordFailure(
    identifier: string,
    userId?: string | null,
  ): Promise<FailureResult> {
    try {
      let attempts = 0;
      let locked = false;

      for (const b of this.buckets(identifier, userId)) {
        const kf = this.key('failed', b.scope, b.id);
        const kl = this.key('locked', b.scope, b.id);

        const n = await this.redis.client.incr(kf);
        if (n === 1) await this.redis.client.expire(kf, LOCKOUT_WINDOW_SEC);
        attempts = Math.max(attempts, n);

        if (n >= LOCKOUT_MAX_ATTEMPTS) {
          await this.redis.client.set(kl, '1', 'EX', this.lockTtl());
          await this.redis.client.del(kf);
          locked = true;
        }
      }

      if (locked) {
        this.logger.warn(
          `Locked account userId=${userId ?? 'unknown'} identifier=${identifier}`,
        );
      }
      return { locked, attempts };
    } catch (e) {
      this.logger.warn(
        `lockout.recordFailure failed open: ${(e as Error).message}`,
      );
      return { locked: false, attempts: 0 };
    }
  }

  async recordSuccess(
    identifier: string,
    userId?: string | null,
  ): Promise<void> {
    try {
      const keys: string[] = [];
      for (const b of this.buckets(identifier, userId)) {
        keys.push(
          this.key('failed', b.scope, b.id),
          this.key('locked', b.scope, b.id),
        );
      }
      await this.redis.client.del(...keys);
    } catch (e) {
      this.logger.warn(
        `lockout.recordSuccess failed open: ${(e as Error).message}`,
      );
    }
  }
}