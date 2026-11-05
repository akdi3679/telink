import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PlayIntegrityService, PlayIntegrityException } from '@telink/core';
import { BizErr } from '@telink/core';

@Controller('auth/integrity')
export class PlayIntegrityController {
  constructor(private readonly playIntegrity: PlayIntegrityService) {}

  /**
   * Client calls this after obtaining a Play Integrity token from
   * Google Play Services. Server verifies and returns the verdict.
   *
   * NOT behind JwtAuthGuard: a new install needs to attest BEFORE
   * it has a session. The nonce binds this call to a server-issued
   * challenge (see GET /auth/integrity/nonce — future).
   */
  @Post('verify')
  @HttpCode(200)
  async verify(@Body() body: { token: string; nonce: string }) {
    if (!body?.token || !body?.nonce) {
      throw BizErr.BadRequest('token and nonce are required');
    }
    try {
      const result = await this.playIntegrity.verify(body.token, body.nonce);
      return result;
    } catch (e) {
      if (e instanceof PlayIntegrityException) {
        throw BizErr.BadRequest(`${e.code}: ${e.message}`);
      }
      throw e;
    }
  }
}
