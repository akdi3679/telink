/// SignupChallengeService - proof-of-work challenge generator + verifier.
///
/// Flow:
///   1. Client calls GET /auth/signup/challenge
///   2. Server generates a random challenge + difficulty, stores in Redis (TTL 5 min)
///   3. Client hashes `challenge:solution` until the result has N leading zero bits
///   4. Client submits `challengeId` + `solution` with /auth/signup/start
///   5. Server verifies + deletes the challenge (single-use)
///
/// Purpose: makes mass-signup attacks cost real CPU time (~0.3-1s per attempt
/// on a mid-range phone). Humans don't notice; bots do.
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@telink/core';
import { createHash, randomBytes, randomUUID } from 'crypto';
import {
  SIGNUP_POW_CHALLENGE_TTL_S,
  SIGNUP_POW_DIFFICULTY,
} from './auth.constants';

export interface PowChallenge {
  challengeId: string;
  challenge: string;
  difficulty: number;
}

export type PowVerifyResult =
  | { ok: true }
  | { ok: false; reason: string };

@Injectable()
export class SignupChallengeService {
  private readonly logger = new Logger(SignupChallengeService.name);

  constructor(private readonly redis: RedisService) {}

  async create(ip: string | null): Promise<PowChallenge> {
    const challengeId = randomUUID();
    const challenge = randomBytes(32).toString('hex');
    const difficulty = SIGNUP_POW_DIFFICULTY;

    await this.redis.client.set(
      `signup:pow:${challengeId}`,
      JSON.stringify({ challenge, difficulty, ip }),
      'EX',
      SIGNUP_POW_CHALLENGE_TTL_S,
    );

    return { challengeId, challenge, difficulty };
  }

  async verify(
    challengeId: string,
    solution: string,
  ): Promise<PowVerifyResult> {
    const raw = await this.redis.client.get(`signup:pow:${challengeId}`);
    if (!raw) return { ok: false, reason: 'challenge_expired' };

    // Single-use: delete before verifying, so concurrent attempts can't race.
    const deleted = await this.redis.client.del(`signup:pow:${challengeId}`);
    if (deleted !== 1) {
      return { ok: false, reason: 'challenge_already_used' };
    }

    let parsed: { challenge: string; difficulty: number };
    try {
      parsed = JSON.parse(raw) as { challenge: string; difficulty: number };
    } catch {
      return { ok: false, reason: 'invalid_challenge_data' };
    }

    const candidate = parseInt(solution, 10);
    if (!Number.isInteger(candidate) || candidate < 0 || candidate > 2 ** 32) {
      return { ok: false, reason: 'invalid_solution' };
    }

    const hash = createHash('sha256')
      .update(`${parsed.challenge}:${candidate}`)
      .digest();

    if (!hasLeadingZeroBits(hash, parsed.difficulty)) {
      return { ok: false, reason: 'insufficient_proof' };
    }

    return { ok: true };
  }
}

function hasLeadingZeroBits(buf: Buffer, bits: number): boolean {
  const fullBytes = Math.floor(bits / 8);
  const remainingBits = bits % 8;

  for (let i = 0; i < fullBytes; i++) {
    if (buf[i] !== 0) return false;
  }

  if (remainingBits > 0) {
    const mask = (0xff << (8 - remainingBits)) & 0xff;
    if ((buf[fullBytes] & mask) !== 0) return false;
  }

  return true;
}