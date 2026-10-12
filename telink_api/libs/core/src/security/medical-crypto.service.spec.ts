import { Test } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MedicalCryptoService } from './medical-crypto.service';

const KEY = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

describe('MedicalCryptoService', () => {
  let service: MedicalCryptoService;
  let config: { get: jest.Mock };

  beforeAll(() => {
    // Silence Nest logger in this spec. Two tests below deliberately trigger
    // decryption failures (wrong key, tampered ciphertext) and expect the
    // service to return null. The service logs an ERROR before returning null,
    // which is correct in production but noisy in test output.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  beforeEach(async () => {
    config = { get: jest.fn((k: string) => (k === 'MEDICAL_MASTER_KEY' ? KEY : undefined)) };
    const mod = await Test.createTestingModule({
      providers: [
        MedicalCryptoService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = mod.get(MedicalCryptoService);
  });

  it('round-trips a string', () => {
    const enc = service.encrypt('Blood type O+');
    expect(enc).not.toBeNull();
    expect(enc).not.toBe('Blood type O+');
    expect(service.decrypt(enc)).toBe('Blood type O+');
  });

  it('returns null for null / empty / undefined', () => {
    expect(service.encrypt(null)).toBeNull();
    expect(service.encrypt(undefined)).toBeNull();
    expect(service.encrypt('')).toBeNull();
    expect(service.decrypt(null)).toBeNull();
    expect(service.decrypt(undefined)).toBeNull();
    expect(service.decrypt('')).toBeNull();
  });

  it('produces a different ciphertext each time (random IV)', () => {
    const a = service.encrypt('same input');
    const b = service.encrypt('same input');
    expect(a).not.toBe(b);
    expect(service.decrypt(a!)).toBe('same input');
    expect(service.decrypt(b!)).toBe('same input');
  });

  it('fails to decrypt with the wrong key', async () => {
    const otherKey = Buffer.alloc(32, 1).toString('base64');
    const cfg2 = { get: jest.fn((k: string) => (k === 'MEDICAL_MASTER_KEY' ? otherKey : undefined)) };
    const mod2 = await Test.createTestingModule({
      providers: [
        MedicalCryptoService,
        { provide: ConfigService, useValue: cfg2 },
      ],
    }).compile();
    const other = mod2.get(MedicalCryptoService);

    const enc = service.encrypt('secret');
    expect(other.decrypt(enc)).toBeNull();
  });

  it('detects tampering (GCM tag)', () => {
    const enc = service.encrypt('secret')!;
    const raw = Buffer.from(enc, 'base64');
    raw[15] ^= 0xff;
    const tampered = raw.toString('base64');
    expect(service.decrypt(tampered)).toBeNull();
  });

  it('throws if MEDICAL_MASTER_KEY is missing', () => {
    const cfgMissing = { get: jest.fn(() => undefined) };
    expect(() => new MedicalCryptoService(cfgMissing as never)).toThrow(
      /MEDICAL_MASTER_KEY/,
    );
  });

  it('throws if MEDICAL_MASTER_KEY is not 32 bytes', () => {
    const tooShort = Buffer.alloc(16, 0).toString('base64');
    const cfgShort = { get: jest.fn(() => tooShort) };
    expect(() => new MedicalCryptoService(cfgShort as never)).toThrow(
      /32 bytes/,
    );
  });
});