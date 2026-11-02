import { Test } from '@nestjs/testing';
import { ProfileSingleService } from './profile-single.service';
import { PrismaService, MedicalCryptoService } from '@telink/core';

describe('ProfileSingleService', () => {
  let service: ProfileSingleService;
  let prisma: any;
  let medicalCrypto: MedicalCryptoService;

  beforeEach(async () => {
    prisma = {
      profile: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
      },
      userMedical: { findUnique: jest.fn(), upsert: jest.fn() },
      userEarnings: { findUnique: jest.fn(), upsert: jest.fn() },
      userCallSmsPrefs: { findUnique: jest.fn(), upsert: jest.fn() },
      userPrivacyPrefs: { findUnique: jest.fn(), upsert: jest.fn() },
      userNotificationPrefs: { findUnique: jest.fn(), upsert: jest.fn() },
    };
    const mod = await Test.createTestingModule({
      providers: [
        ProfileSingleService,
        { provide: PrismaService, useValue: prisma },
        MedicalCryptoService,
      ],
    })
      .overrideProvider(MedicalCryptoService)
      .useValue({
        encrypt: (s: string | null | undefined) =>
          s == null || s === '' ? null : `enc:${s}`,
        decrypt: (s: string | null | undefined) =>
          s ? String(s).replace(/^enc:/, '') : null,
      })
      .compile();
    service = mod.get(ProfileSingleService);
    medicalCrypto = mod.get(MedicalCryptoService);
  });

  describe('Medical', () => {
    it('getMedical returns defaults when no row', async () => {
      prisma.userMedical.findUnique.mockResolvedValue(null);
      const r = await service.getMedical('u1');
      expect(r.blood).toBeNull();
      expect(r.organDonor).toBe(false);
    });

    it('getMedical decrypts each string field', async () => {
      prisma.userMedical.findUnique.mockResolvedValue({
        userId: 'u1',
        problemEnc: 'enc:headache',
        noteEnc: null,
        allergiesEnc: 'enc:peanuts',
        treatmentEnc: null,
        bloodEnc: 'enc:O+',
        weightEnc: 'enc:70',
        heightEnc: null,
        emergencyNameEnc: null,
        emergencyPhoneEnc: null,
        emergencyRelationEnc: null,
        organDonor: true,
      });
      const r = await service.getMedical('u1');
      expect(r.problem).toBe('headache');
      expect(r.allergies).toBe('peanuts');
      expect(r.blood).toBe('O+');
      expect(r.organDonor).toBe(true);
    });

    it('upsertMedical encrypts each provided field, skips undefined', async () => {
      prisma.userMedical.upsert.mockResolvedValue({});
      prisma.userMedical.findUnique.mockResolvedValue(null);
      await service.upsertMedical('u1', { blood: 'A-', weight: '80' });
      const arg = prisma.userMedical.upsert.mock.calls[0][0];
      expect(arg.create.bloodEnc).toBe('enc:A-');
      expect(arg.create.weightEnc).toBe('enc:80');
      expect(arg.create.problemEnc).toBeUndefined();
    });

    it('upsertMedical respects organDonor boolean', async () => {
      prisma.userMedical.upsert.mockResolvedValue({});
      prisma.userMedical.findUnique.mockResolvedValue(null);
      await service.upsertMedical('u1', { organDonor: true });
      const arg = prisma.userMedical.upsert.mock.calls[0][0];
      expect(arg.create.organDonor).toBe(true);
    });
  });

  describe('Earnings', () => {
    it('returns defaults when no row', async () => {
      prisma.userEarnings.findUnique.mockResolvedValue(null);
      const r = await service.getEarnings('u1');
      expect(r).toEqual({ hourlyRate: null, currency: 'TND' });
    });

    it('upsertEarnings uppercases currency', async () => {
      prisma.userEarnings.upsert.mockResolvedValue({});
      prisma.userEarnings.findUnique.mockResolvedValue({
        userId: 'u1',
        hourlyRate: 50,
        currency: 'EUR',
      });
      const r = await service.upsertEarnings('u1', {
        hourlyRate: 50,
        currency: 'eur',
      });
      const arg = prisma.userEarnings.upsert.mock.calls[0][0];
      expect(arg.create.currency).toBe('EUR');
      expect(r.currency).toBe('EUR');
    });
  });

  describe('Preferences', () => {
    it('call-sms defaults', async () => {
      prisma.userCallSmsPrefs.findUnique.mockResolvedValue(null);
      const r = await service.getCallSmsPrefs('u1');
      expect(r.instantMessage).toBe(true);
      expect(r.callSound).toBeNull();
    });

    it('privacy defaults', async () => {
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
      const r = await service.getPrivacyPrefs('u1');
      expect(r.showPhone).toBe(true);
      expect(r.allowMessagesFrom).toBe('everyone');
    });

    it('notification defaults', async () => {
      prisma.userNotificationPrefs.findUnique.mockResolvedValue(null);
      const r = await service.getNotificationPrefs('u1');
      expect(r.pushEnabled).toBe(true);
      expect(r.newsDigest).toBe(true);
    });

    it('upsertPrivacyPrefs skips undefined', async () => {
      prisma.userPrivacyPrefs.upsert.mockResolvedValue({});
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
      await service.upsertPrivacyPrefs('u1', { showPhone: false });
      const arg = prisma.userPrivacyPrefs.upsert.mock.calls[0][0];
      expect(arg.create.showPhone).toBe(false);
      expect(arg.create.showEmail).toBeUndefined();
    });
  });
});