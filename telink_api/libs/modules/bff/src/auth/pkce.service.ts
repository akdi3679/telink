import { Injectable } from '@nestjs/common';
import { RedisService } from '@telink/core';
import { randomBytes, createHash } from 'crypto';

const STATE_TTL_SEC = 300; // 5 min

@Injectable()
export class PkceService {
  constructor(private readonly redis: RedisService) {}

  async begin(): Promise<{ state: string; codeChallenge: string }> {
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(verifier)
      .digest('base64url');
    await this.redis.client.set(
      `bff:state:${state}`,
      verifier,
      'EX',
      STATE_TTL_SEC,
    );
    return { state, codeChallenge };
  }

  async consume(state: string): Promise<string | null> {
    const key = `bff:state:${state}`;
    const verifier = await this.redis.client.get(key);
    if (!verifier) return null;
    await this.redis.client.del(key);
    return verifier;
  }
}