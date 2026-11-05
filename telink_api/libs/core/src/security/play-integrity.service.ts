import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';
import { decodeProtectedHeader, importJWK, jwtVerify, type JWK } from 'jose';

export interface PlayIntegrityResult {
  ok: true;
  verdicts: string[];
  packageName: string;
  timestampMs: number;
}

export type PlayIntegrityError =
  | 'TOKEN_MALFORMED'
  | 'SIGNATURE_INVALID'
  | 'ISSUER_MISMATCH'
  | 'PACKAGE_MISMATCH'
  | 'TOKEN_EXPIRED'
  | 'NONCE_REQUIRED'
  | 'NONCE_MISMATCH'
  | 'NONCE_REPLAY';

export class PlayIntegrityException extends Error {
  constructor(public readonly code: PlayIntegrityError, msg?: string) {
    super(msg ?? code);
  }
}

const PLAY_INTEGRITY_ISSUER = 'https://playintegrity.googleapis.com/';
const MAX_TOKEN_AGE_MS = 5 * 60 * 1000;
const NONCE_TTL_SEC = 300;
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

@Injectable()
export class PlayIntegrityService {
  private readonly logger = new Logger(PlayIntegrityService.name);
  private cachedKeys: { fetchedAt: number; keys: JWK[] } | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async verify(token: string, expectedNonce: string): Promise<PlayIntegrityResult> {
    if (!token || typeof token !== 'string') {
      throw new PlayIntegrityException('TOKEN_MALFORMED');
    }
    if (!expectedNonce || expectedNonce.length < 16) {
      throw new PlayIntegrityException('NONCE_REQUIRED', 'Nonce must be >= 16 chars');
    }

    // 1. Decode header
    let header: { alg?: string; kid?: string };
    try {
      header = decodeProtectedHeader(token);
    } catch {
      throw new PlayIntegrityException('TOKEN_MALFORMED', 'Bad JWT header');
    }
    if (!header.kid) {
      throw new PlayIntegrityException('TOKEN_MALFORMED', 'Missing kid');
    }

    // 2. Fetch Google's public key for this kid
    const jwk = await this.getGoogleKey(header.kid);
    if (!jwk) {
      throw new PlayIntegrityException('SIGNATURE_INVALID', 'Unknown kid');
    }

    // 3. Verify signature
    let payload: Record<string, unknown>;
    try {
      const key = await importJWK(jwk, header.alg ?? 'RS256');
      const verified = await jwtVerify(token, key, {
        algorithms: [header.alg ?? 'RS256'],
        clockTolerance: 10,
      });
      payload = verified.payload as Record<string, unknown>;
    } catch {
      throw new PlayIntegrityException('SIGNATURE_INVALID');
    }

    // 4. Issuer check
    if (payload.iss !== PLAY_INTEGRITY_ISSUER) {
      throw new PlayIntegrityException('ISSUER_MISMATCH', `Got ${payload.iss}`);
    }

    // 5. Package name check
    const expectedPackage =
      this.config.get<string>('ANDROID_PACKAGE_NAME') ?? 'com.example.telink_app';
    if (payload.packageName !== expectedPackage) {
      throw new PlayIntegrityException(
        'PACKAGE_MISMATCH',
        `Got ${payload.packageName}, expected ${expectedPackage}`,
      );
    }

    // 6. Timestamp freshness
    const requestDetails = (payload.requestDetails ?? {}) as {
      timestampMillis?: string;
      nonce?: string;
    };
    const timestampMs = Number(requestDetails.timestampMillis ?? 0);
    if (!timestampMs || Date.now() - timestampMs > MAX_TOKEN_AGE_MS) {
      throw new PlayIntegrityException('TOKEN_EXPIRED', 'Token older than 5 min');
    }

    // 7. Nonce match
    if (requestDetails.nonce !== expectedNonce) {
      throw new PlayIntegrityException('NONCE_MISMATCH');
    }

    // 8. Nonce replay (Redis SET NX)
    const nonceKey = `pi:nonce:${expectedNonce}`;
    const set = await this.redis.client.set(nonceKey, '1', 'EX', NONCE_TTL_SEC, 'NX');
    if (set !== 'OK') {
      throw new PlayIntegrityException('NONCE_REPLAY', 'Nonce already consumed');
    }

    // 9. Extract verdicts
    const deviceIntegrity = (payload.deviceIntegrity ?? {}) as {
      deviceRecognitionVerdict?: string[];
    };
    const verdicts = deviceIntegrity.deviceRecognitionVerdict ?? [];

    return {
      ok: true,
      verdicts,
      packageName: expectedPackage,
      timestampMs,
    };
  }

  private async getGoogleKey(kid: string): Promise<JWK | null> {
    const now = Date.now();
    if (this.cachedKeys && now - this.cachedKeys.fetchedAt < 24 * 60 * 60 * 1000) {
      const hit = this.cachedKeys.keys.find((k) => (k as { kid?: string }).kid === kid);
      if (hit) return hit;
    }
    try {
      const res = await fetch(GOOGLE_JWKS_URL);
      if (!res.ok) return null;
      const body = (await res.json()) as { keys?: JWK[] };
      const keys = body.keys ?? [];
      this.cachedKeys = { fetchedAt: now, keys };
      return keys.find((k) => (k as { kid?: string }).kid === kid) ?? null;
    } catch (e) {
      this.logger.warn(`JWKS fetch failed: ${(e as Error).message}`);
      return null;
    }
  }
}
