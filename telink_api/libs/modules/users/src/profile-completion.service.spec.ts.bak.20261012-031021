import { Test } from '@nestjs/testing';
import { ProfileCompletionService } from './profile-completion.service';
import { PrismaService } from '@telink/core';

describe('ProfileCompletionService', () => {
  let service: ProfileCompletionService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      profile: { findUnique: jest.fn() },
      userMedical: { findUnique: jest.fn() },
      userEarnings: { findUnique: jest.fn() },
      userCallSmsPrefs: { findUnique: jest.fn() },
      userPrivacyPrefs: { findUnique: jest.fn() },
      userNotificationPrefs: { findUnique: jest.fn() },
      userSkill: { count: jest.fn() },
      userEducation: { count: jest.fn() },
      userExperience: { count: jest.fn() },
      userHobby: { count: jest.fn() },
      userInterest: { count: jest.fn() },
      userTravel: { count: jest.fn() },
      userFormation: { count: jest.fn() },
      userAssociatedName: { count: jest.fn() },
    };
    const mod = await Test.createTestingModule({
      providers: [
        ProfileCompletionService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = mod.get(ProfileCompletionService);
  });

  function setAll(count: number) {
    prisma.userSkill.count.mockResolvedValue(count);
    prisma.userEducation.count.mockResolvedValue(count);
    prisma.userExperience.count.mockResolvedValue(count);
    prisma.userHobby.count.mockResolvedValue(count);
    prisma.userInterest.count.mockResolvedValue(count);
    prisma.userTravel.count.mockResolvedValue(count);
    prisma.userFormation.count.mockResolvedValue(count);
    prisma.userAssociatedName.count.mockResolvedValue(count);
  }

  it('returns 12 sections', async () => {
    prisma.profile.findUnique.mockResolvedValue(null);
    prisma.userMedical.findUnique.mockResolvedValue(null);
    prisma.userEarnings.findUnique.mockResolvedValue(null);
    prisma.userCallSmsPrefs.findUnique.mockResolvedValue(null);
    prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
    prisma.userNotificationPrefs.findUnique.mockResolvedValue(null);
    setAll(0);

    const r = await service.compute('u1');
    expect(r.sections.length).toBe(12);
    expect(r.percent).toBe(0);
  });

  it('100% when everything is filled', async () => {
    prisma.profile.findUnique.mockResolvedValue({
      firstName: 'A', lastName: 'B', role: 'r', jobTitle: 't',
      headline: 'h', bio: 'b', workTitle: 'w', workCompany: 'c',
      city: 'Tunis', country: 'TN', photoUrl: 'p', bannerUrl: 'bn',
      timeOfWeek: 40, dateOfBirth: new Date(),
    });
    prisma.userMedical.findUnique.mockResolvedValue({
      bloodEnc: 'x', weightEnc: 'x', heightEnc: 'x',
      emergencyNameEnc: 'x', emergencyPhoneEnc: 'x', emergencyRelationEnc: 'x',
      problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
    });
    prisma.userEarnings.findUnique.mockResolvedValue({ hourlyRate: 50 });
    prisma.userCallSmsPrefs.findUnique.mockResolvedValue({ userId: 'u1' });
    prisma.userPrivacyPrefs.findUnique.mockResolvedValue({ userId: 'u1' });
    prisma.userNotificationPrefs.findUnique.mockResolvedValue({ userId: 'u1' });
    setAll(1);

    const r = await service.compute('u1');
    expect(r.percent).toBe(100);
    for (const s of r.sections) expect(s.filled).toBe(s.total);
  });

  it('medical requires >=3 of 6 core fields', async () => {
    prisma.profile.findUnique.mockResolvedValue(null);
    prisma.userMedical.findUnique.mockResolvedValue({
      bloodEnc: 'x', weightEnc: 'x', heightEnc: 'x',
      emergencyNameEnc: null, emergencyPhoneEnc: null, emergencyRelationEnc: null,
      problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
    });
    prisma.userEarnings.findUnique.mockResolvedValue(null);
    prisma.userCallSmsPrefs.findUnique.mockResolvedValue(null);
    prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
    prisma.userNotificationPrefs.findUnique.mockResolvedValue(null);
    setAll(0);

    const r = await service.compute('u1');
    const medical = r.sections.find((s) => s.key === 'medical')!;
    expect(medical.filled).toBe(1);
  });

  it('medical below threshold -> not filled', async () => {
    prisma.profile.findUnique.mockResolvedValue(null);
    prisma.userMedical.findUnique.mockResolvedValue({
      bloodEnc: 'x', weightEnc: 'x', heightEnc: null,
      emergencyNameEnc: null, emergencyPhoneEnc: null, emergencyRelationEnc: null,
      problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
    });
    prisma.userEarnings.findUnique.mockResolvedValue(null);
    prisma.userCallSmsPrefs.findUnique.mockResolvedValue(null);
    prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
    prisma.userNotificationPrefs.findUnique.mockResolvedValue(null);
    setAll(0);

    const r = await service.compute('u1');
    const medical = r.sections.find((s) => s.key === 'medical')!;
    expect(medical.filled).toBe(0);
  });
});