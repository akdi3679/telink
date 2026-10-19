import { Controller, Get, Ip } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SignupChallengeService } from './signup-challenge.service';

@Controller('auth/signup')
export class SignupChallengeController {
  constructor(private readonly challenge: SignupChallengeService) {}

  /**
   * GET /auth/signup/challenge
   *
   * Returns { challengeId, challenge, difficulty }. Client must solve it
   * before calling /auth/signup/start.
   *
   * Public endpoint (no auth). Rate-limited to 20/min per IP to prevent
   * challenge-flooding.
   */
  @Get('challenge')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async get(@Ip() ip: string) {
    return this.challenge.create(ip ?? null);
  }
}