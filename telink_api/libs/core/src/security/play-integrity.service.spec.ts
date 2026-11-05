import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SignJWT, generateKeyPair, type KeyLike } from 'jose';
import { PlayIntegrityService, PlayIntegrityException } from './play-integrity.service';
import { RedisService } from '../redis/redis.service';

describe('PlayIntegrityService', () => {
  let service: PlayIntegrityService;
  let privateKey: KeyLike;
  let publicJwk: Record<string, unknown>;
  const TEST_KID = 'test-key-1';
  const TEST_NONCE = 'a'.repeat(32);
  const TEST_PACKAGE = 'com.example.telink_app';

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256', { extractable: true });
    privateKey = pair.privateKey;
    publicJwk = { ...(await (await import('jose')).exportJWK(pair.publicKey)), kid: TEST_KID, alg: 'RS256' };
  });

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        PlayIntegrityService,
        { provide: ConfigService, useValue: { get: (k: string) => k === 'ANDROID_PACKAGE_NAME' ? TEST_PACKAGE : undefined } },
        { provide: RedisService, useValue: { client: { set: jest.fn().mockResolvedValue('OK'), get: jest.fn().mockResolvedValue(null) } } },
      ],
    }).compile();
    service = module.get(PlayIntegrityService);

    // Patch getGoogleKey to return our test JWK
    (service as any).getGoogleKey = async (kid: string) => kid === TEST_KID ? publicJwk : null;
  });

  async function signToken(overrides: Record<string, unknown> = {}) {
    const base = {
      iss: 'https://playintegrity.googleapis.com/',
      packageName: TEST_PACKAGE,
      requestDetails: {
        timestampMillis: String(Date.now()),
        nonce: TEST_NONCE,
      },
      deviceIntegrity: {
        deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'],
      },
    };
    const payload = { ...base, ...overrides };
    return new SignJWT(payload).setProtectedHeader({ alg: 'RS256', kid: TEST_KID }).setExpirationTime('5m').sign(privateKey);
  }

  it('accepts a valid token', async () => {
    const token = await signToken();
    const result = await service.verify(token, TEST_NONCE);
    expect(result.ok).toBe(true);
    expect(result.verdicts).toContain('MEETS_DEVICE_INTEGRITY');
  });

  it('rejects malformed token', async () => {
    await expect(service.verify('not-a-jwt', TEST_NONCE)).rejects.toMatchObject({ code: 'TOKEN_MALFORMED' });
  });

  it('rejects wrong issuer', async () => {
    const token = await signToken({ iss: 'https://evil.example.com/' });
    await expect(service.verify(token, TEST_NONCE)).rejects.toMatchObject({ code: 'ISSUER_MISMATCH' });
  });

  it('rejects wrong package name', async () => {
    const token = await signToken({ packageName: 'com.evil.app' });
    await expect(service.verify(token, TEST_NONCE)).rejects.toMatchObject({ code: 'PACKAGE_MISMATCH' });
  });

  it('rejects expired token (older than 5 min)', async () => {
    const token = await signToken({ requestDetails: { timestampMillis: String(Date.now() - 10 * 60 * 1000), nonce: TEST_NONCE } });
    await expect(service.verify(token, TEST_NONCE)).rejects.toMatchObject({ code: 'TOKEN_EXPIRED' });
  });

  it('rejects nonce mismatch', async () => {
    const token = await signToken();
    await expect(service.verify(token, 'b'.repeat(32))).rejects.toMatchObject({ code: 'NONCE_MISMATCH' });
  });

  it('rejects nonce replay (Redis SET NX returns null)', async () => {
    const module = await Test.createTestingModule({
      providers: [
        PlayIntegrityService,
        { provide: ConfigService, useValue: { get: (k: string) => k === 'ANDROID_PACKAGE_NAME' ? TEST_PACKAGE : undefined } },
        { provide: RedisService, useValue: { client: { set: jest.fn().mockResolvedValue(null) } } },
      ],
    }).compile();
    const svc = module.get(PlayIntegrityService);
    (svc as any).getGoogleKey = async () => publicJwk;
    const token = await signToken();
    await expect(svc.verify(token, TEST_NONCE)).rejects.toMatchObject({ code: 'NONCE_REPLAY' });
  });
});
