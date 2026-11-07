import { Test } from '@nestjs/testing';
import { ProfileService } from './profile.service';
import { ProfileCompletionService } from './profile-completion.service';
import { PrismaService, MedicalCryptoService } from '@telink/core';
import { AuthService } from '@telink/modules/auth';

describe('ProfileService', () => {
  let service: ProfileService;
  let prisma: any;
  let completion: any;

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn() },
    };
    completion = { compute: jest.fn().mockResolvedValue({ percent: 0, sections: [] }) };
    const mod = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: PrismaService, useValue: prisma },
        { provide: MedicalCryptoService, useValue: { encrypt: jest.fn(), decrypt: jest.fn() } },
        { provide: ProfileCompletionService, useValue: completion },
        {
          provide: AuthService,
          useValue: {
            reissueAccessTokenForSession: jest.fn(),
            issueTokensForUser: jest.fn(),
          },
        },
      ],
    }).compile();
    service = mod.get(ProfileService);
  });

  it('getMyProfile returns full fiche', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1', phone: '+216', email: 'a@b.com', emailVerified: true,
      role: 'user', status: 'active', createdAt: new Date(),
      profile: { firstName: 'A' },
      medical: null,
      earnings: null, callSmsPrefs: null, privacyPrefs: null, notificationPrefs: null,
      skills: [], education: [], experiences: [], hobbies: [], interests: [],
      travels: [], formations: [], associatedNames: [],
    });
    const r: any = await service.getMyProfile('u1');
    expect(r.user.id).toBe('u1');
    expect(r.profile.firstName).toBe('A');
    expect(r.hasMedical).toBe(false);
    expect(r.skills).toEqual([]);
  });

  it('getMyProfile sets hasMedical=true when a medical row exists', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1', phone: '+216', email: 'a@b.com', emailVerified: true,
      role: 'user', status: 'active', createdAt: new Date(),
      profile: { firstName: 'A' },
      medical: { userId: 'u1' },
      earnings: null, callSmsPrefs: null, privacyPrefs: null, notificationPrefs: null,
      skills: [], education: [], experiences: [], hobbies: [], interests: [],
      travels: [], formations: [], associatedNames: [],
    });
    const r: any = await service.getMyProfile('u1');
    expect(r.hasMedical).toBe(true);
    expect(r.medical).toBeUndefined();
  });

  it('getMyProfile throws if user missing', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.getMyProfile('nope')).rejects.toThrow(/not found/i);
  });

  it('getCompletion delegates', async () => {
    const r = await service.getCompletion('u1');
    expect(completion.compute).toHaveBeenCalledWith('u1');
    expect(r).toEqual({ percent: 0, sections: [] });
  });
});