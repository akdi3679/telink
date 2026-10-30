import { Test } from '@nestjs/testing';
import { ProfileCompletionService } from './profile-completion.service';
import { PrismaService } from '@telink/core';

describe('ProfileCompletionService', () => {
  let service: ProfileCompletionService;
  let prisma: { user: { findUnique: jest.Mock } };

  beforeEach(async () => {
    prisma = { user: { findUnique: jest.fn() } };
    const mod = await Test.createTestingModule({
      providers: [
        ProfileCompletionService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = mod.get(ProfileCompletionService);
  });

  function emptyUser() {
    return {
      id: 'u1',
      profile: null,
      medical: null,
      earnings: null,
      callSmsPrefs: null,
      privacyPrefs: null,
      notificationPrefs: null,
      skills: [],
      education: [],
      experiences: [],
      hobbies: [],
      interests: [],
      travels: [],
      formations: [],
      associatedNames: [],
        services: [],
    };
  }

  it('returns 13 sections, 0% when nothing set', async () => {
    prisma.user.findUnique.mockResolvedValue(emptyUser());
    const r = await service.compute('u1');
    expect(r.sections.length).toBe(13);
    expect(r.percent).toBe(0);
    const keys = r.sections.map((s) => s.key);
    expect(keys).toEqual([
      'base', 'medical', 'earnings', 'skills', 'education', 'experience',
      'hobbies', 'interests', 'travels', 'formations', 'associated-names',
      'services', 'preferences',
    ]);
  });

  it('100% when everything is filled', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      profile: {
        firstName: 'A', lastName: 'B', role: 'r', jobTitle: 't',
        headline: 'h', bio: 'b', workTitle: 'w', workCompany: 'c',
        city: 'Tunis', country: 'TN', photoUrl: 'p', bannerUrl: 'bn',
        timeOfWeek: 40, dateOfBirth: new Date(),
      },
      medical: {
        bloodEnc: 'x', weightEnc: 'x', heightEnc: 'x',
        emergencyNameEnc: 'x', emergencyPhoneEnc: 'x', emergencyRelationEnc: 'x',
        problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
      },
      earnings: { hourlyRate: 50 },
      callSmsPrefs: { userId: 'u1' },
      privacyPrefs: { userId: 'u1' },
      notificationPrefs: { userId: 'u1' },
      skills: [{ id: '1' }],
      education: [{ id: '1' }],
      experiences: [{ id: '1' }],
      hobbies: [{ id: '1' }],
      interests: [{ id: '1' }],
      travels: [{ id: '1' }],
      formations: [{ id: '1' }],
      services: [{ id: '1' }],
      associatedNames: [{ id: '1' }],
    });
    const r = await service.compute('u1');
    expect(r.percent).toBe(100);
    for (const s of r.sections) expect(s.filled).toBe(s.total);
  });

  it('medical >= 3 of 6 core fields -> filled', async () => {
    prisma.user.findUnique.mockResolvedValue({
      ...emptyUser(),
      medical: {
        bloodEnc: 'x', weightEnc: 'x', heightEnc: 'x',
        emergencyNameEnc: null, emergencyPhoneEnc: null, emergencyRelationEnc: null,
        problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
      },
    });
    const r = await service.compute('u1');
    const m = r.sections.find((s) => s.key === 'medical')!;
    expect(m.filled).toBe(1);
  });

  it('medical below threshold -> not filled', async () => {
    prisma.user.findUnique.mockResolvedValue({
      ...emptyUser(),
      medical: {
        bloodEnc: 'x', weightEnc: 'x', heightEnc: null,
        emergencyNameEnc: null, emergencyPhoneEnc: null, emergencyRelationEnc: null,
        problemEnc: null, noteEnc: null, allergiesEnc: null, treatmentEnc: null,
      },
    });
    const r = await service.compute('u1');
    const m = r.sections.find((s) => s.key === 'medical')!;
    expect(m.filled).toBe(0);
  });

  it('throws if user not found', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.compute('nope')).rejects.toThrow(/not found/i);
  });
});