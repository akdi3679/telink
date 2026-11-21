import { Test } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService, MedicalCryptoService } from '@telink/core';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn() },
      profile: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
      userPrivacyPrefs: { findUnique: jest.fn() },
      userMedical: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: MedicalCryptoService, useValue: { encrypt: jest.fn((s) => s), decrypt: jest.fn(() => null) } },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  describe('getMe', () => {
    it('returns user + profile', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        phone: '+216',
        email: 'a@b.com',
        emailVerified: true,
        status: 'active',
        createdAt: new Date(),
        profile: { firstName: 'A' },
      });
      const res: any = await service.getMe('u-1');
      expect(res.user.id).toBe('u-1');
      expect(res.profile?.firstName).toBe('A');
    });

    it('throws if user missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.getMe('nope')).rejects.toThrow(/not found/i);
    });
  });

  describe('updateMe', () => {
    it('updates provided fields only', async () => {
      prisma.profile.findUnique.mockResolvedValue({ userId: 'u-1' });
      prisma.profile.update.mockResolvedValue({
        userId: 'u-1',
        headline: 'New',
      });
      const res: any = await service.updateMe('u-1', { headline: 'New' });
      expect(res.profile?.headline).toBe('New');
      const arg = prisma.profile.update.mock.calls[0][0];
      expect(arg.data).toEqual({ headline: 'New' });
    });

    it('throws if profile missing', async () => {
      prisma.profile.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMe('nope', { headline: 'X' }),
      ).rejects.toThrow(/not found/i);
    });

    it('converts dateOfBirth string to Date', async () => {
      prisma.profile.findUnique.mockResolvedValue({ userId: 'u-1' });
      prisma.profile.update.mockResolvedValue({ userId: 'u-1' });
      await service.updateMe('u-1', { dateOfBirth: '1990-05-15' });
      const arg = prisma.profile.update.mock.calls[0][0];
      expect(arg.data.dateOfBirth).toBeInstanceOf(Date);
    });
  });

  describe('usernameAvailable', () => {
    it('returns true for free valid name', async () => {
      prisma.profile.findFirst.mockResolvedValue(null);
      expect(await service.usernameAvailable('free_name')).toBe(true);
    });

    it('returns false for taken name', async () => {
      prisma.profile.findFirst.mockResolvedValue({ userId: 'other' });
      expect(await service.usernameAvailable('taken')).toBe(false);
    });

    it('returns false for reserved name', async () => {
      expect(await service.usernameAvailable('admin')).toBe(false);
    });

    it('returns false for invalid format', async () => {
      expect(await service.usernameAvailable('A')).toBe(false);
      expect(await service.usernameAvailable('a b')).toBe(false);
    });
  });

  describe('updateMe username cooldown', () => {
    it('blocks change within 60 days', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        userId: 'u-1',
        username: 'old_name',
        usernameChangedAt: new Date(),
      });
      await expect(
        service.updateMe('u-1', { username: 'new_name' }),
      ).rejects.toThrow(/can be changed again/i);
    });

    it('allows change after 60 days', async () => {
      const past = new Date(Date.now() - 61 * 24 * 60 * 60 * 1000);
      prisma.profile.findUnique.mockResolvedValue({
        userId: 'u-1',
        username: 'old_name',
        usernameChangedAt: past,
      });
      prisma.profile.update.mockResolvedValue({
        userId: 'u-1',
        username: 'new_name',
        usernameChangedAt: new Date(),
      });
      const res: any = await service.updateMe('u-1', { username: 'new_name' });
      expect(res.profile.username).toBe('new_name');
    });

    it('skips cooldown when no actual change', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        userId: 'u-1',
        username: 'same_name',
        usernameChangedAt: new Date(),
      });
      prisma.profile.update.mockResolvedValue({
        userId: 'u-1',
        username: 'same_name',
      });
      await service.updateMe('u-1', { username: 'same_name' });
      const call = prisma.profile.update.mock.calls[0][0];
      expect(call.data.username).toBeUndefined();
      expect(call.data.usernameChangedAt).toBeUndefined();
    });
  });
  describe('getPublic', () => {
    const fullUser = {
      id: 'u-1',
      phone: '+216',
      email: 'a@b.com',
      emailVerified: true,
      status: 'active',
      createdAt: new Date(),
      profile: { firstName: 'A', bio: 'hi', city: 'Tunis', country: 'TN' },
    };

    it('owner gets full record, no prefs lookup', async () => {
      prisma.user.findUnique.mockResolvedValue(fullUser);
      const res: any = await service.getPublic('u-1', 'u-1');
      expect(res.user.email).toBe('a@b.com');
      expect(res.user.phone).toBe('+216');
      expect(res.profile?.bio).toBe('hi');
      expect(prisma.userPrivacyPrefs.findUnique).not.toHaveBeenCalled();
    });

    it('admin gets full record, no prefs lookup', async () => {
      prisma.user.findUnique.mockResolvedValue(fullUser);
      const res: any = await service.getPublic('u-1', 'admin-99', 'admin');
      expect(res.user.email).toBe('a@b.com');
      expect(prisma.userPrivacyPrefs.findUnique).not.toHaveBeenCalled();
    });

    it('super_admin gets full record, no prefs lookup', async () => {
      prisma.user.findUnique.mockResolvedValue(fullUser);
      const res: any = await service.getPublic('u-1', 'admin-99', 'super_admin');
      expect(res.user.email).toBe('a@b.com');
      expect(prisma.userPrivacyPrefs.findUnique).not.toHaveBeenCalled();
    });

    it('stranger with no prefs row gets permissive defaults', async () => {
      // New M2 contract: account email/phone NEVER exposed to strangers.
      prisma.user.findUnique.mockResolvedValue(fullUser);
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue(null);
      const res: any = await service.getPublic('u-1', 'other-user');
      expect(res.user.email).toBeUndefined();
      expect(res.user.phone).toBeUndefined();
      expect(res.profile?.city).toBe('Tunis');
    });

    it('stranger with showEmail=false gets no email field', async () => {
      // New M2 contract: account email/phone NEVER exposed to strangers.
      prisma.user.findUnique.mockResolvedValue(fullUser);
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue({
        userId: 'u-1',
        showPhone: true,
        showEmail: false,
        showLocation: true,
      });
      const res: any = await service.getPublic('u-1', 'other-user');
      expect(res.user.email).toBeUndefined();
      expect(res.user.phone).toBeUndefined();
    });

    it('stranger with showPhone=false gets no phone field', async () => {
      // New M2 contract: account email/phone NEVER exposed to strangers.
      prisma.user.findUnique.mockResolvedValue(fullUser);
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue({
        userId: 'u-1',
        showPhone: false,
        showEmail: true,
        showLocation: true,
      });
      const res: any = await service.getPublic('u-1', 'other-user');
      expect(res.user.phone).toBeUndefined();
      expect(res.user.email).toBeUndefined();
    });

    it('stranger with showLocation=false gets null location fields', async () => {
      prisma.user.findUnique.mockResolvedValue(fullUser);
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue({
        userId: 'u-1',
        showPhone: true,
        showEmail: true,
        showLocation: false,
      });
      const res: any = await service.getPublic('u-1', 'other-user');
      expect(res.profile.city).toBeNull();
      expect(res.profile.country).toBeNull();
    });

    it('stranger still sees non-private fields (firstName, bio)', async () => {
      prisma.user.findUnique.mockResolvedValue(fullUser);
      prisma.userPrivacyPrefs.findUnique.mockResolvedValue({
        userId: 'u-1',
        showPhone: false,
        showEmail: false,
        showLocation: false,
      });
      const res: any = await service.getPublic('u-1', 'other-user');
      expect(res.profile.firstName).toBe('A');
      expect(res.profile.bio).toBe('hi');
    });

    it('throws if target user missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.getPublic('nope', 'u-1')).rejects.toThrow(/not found/i);
    });
  });
});