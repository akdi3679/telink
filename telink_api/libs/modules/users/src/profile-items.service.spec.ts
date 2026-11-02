import { Test } from '@nestjs/testing';
import { ProfileItemsService } from './profile-items.service';
import { PrismaService } from '@telink/core';

describe('ProfileItemsService', () => {
  let service: ProfileItemsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      userSkill: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userEducation: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },

      userRole: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn(),
        create: jest.fn(),
      },
      userExperience: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userHobby: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userInterest: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userTravel: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userFormation: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userAssociatedName: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const mod = await Test.createTestingModule({
      providers: [
        ProfileItemsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = mod.get(ProfileItemsService);
  });

  describe('Skills', () => {
    it('createSkill forwards userId + dto', async () => {
      prisma.userSkill.create.mockResolvedValue({ id: 's1' });
      await service.createSkill('u1', { name: 'TS' });
      expect(prisma.userSkill.create).toHaveBeenCalledWith({
        data: { userId: 'u1', name: 'TS' },
      });
    });

    it('updateSkill throws 404 when row missing', async () => {
      prisma.userSkill.findUnique.mockResolvedValue(null);
      await expect(
        service.updateSkill('u1', 'x', { name: 'Y' }),
      ).rejects.toThrow(/not found/i);
    });

    it('updateSkill throws 403 when row belongs to another user', async () => {
      prisma.userSkill.findUnique.mockResolvedValue({ id: 's1', userId: 'other' });
      await expect(
        service.updateSkill('u1', 's1', { name: 'Y' }),
      ).rejects.toThrow(/not your/i);
    });

    it('updateSkill succeeds when owner matches', async () => {
      prisma.userSkill.findUnique.mockResolvedValue({ id: 's1', userId: 'u1' });
      prisma.userSkill.update.mockResolvedValue({ id: 's1', name: 'Y' });
      const r = await service.updateSkill('u1', 's1', { name: 'Y' });
      expect(r).toEqual({ id: 's1', name: 'Y' });
    });
  });

  describe('Hobbies', () => {
    it('createHobby forwards name only', async () => {
      prisma.userHobby.create.mockResolvedValue({ id: 'h1' });
      await service.createHobby('u1', { name: 'Chess' });
      expect(prisma.userHobby.create).toHaveBeenCalledWith({
        data: { userId: 'u1', name: 'Chess' },
      });
    });

    it('deleteHobby throws 403 for wrong owner', async () => {
      prisma.userHobby.findUnique.mockResolvedValue({ id: 'h1', userId: 'other' });
      await expect(service.deleteHobby('u1', 'h1')).rejects.toThrow(/not your/i);
    });
  });

  describe('Travels', () => {
    it('createTravel forwards country + year', async () => {
      prisma.userTravel.create.mockResolvedValue({ id: 't1' });
      await service.createTravel('u1', { country: 'FR', year: 2020 });
      expect(prisma.userTravel.create).toHaveBeenCalledWith({
        data: { userId: 'u1', country: 'FR', year: 2020 },
      });
    });
  });

  describe('Education (dates)', () => {
    it('createEducation converts date strings to Date', async () => {
      prisma.userEducation.create.mockResolvedValue({ id: 'e1' });
      await service.createEducation('u1', {
        school: 'MIT',
        startDate: '2020-09-01',
        endDate: '2024-06-30',
      });
      const arg = prisma.userEducation.create.mock.calls[0][0];
      expect(arg.data.school).toBe('MIT');
      expect(arg.data.startDate).toBeInstanceOf(Date);
      expect(arg.data.endDate).toBeInstanceOf(Date);
    });

    it('updateEducation omits undefined fields', async () => {
      prisma.userEducation.findUnique.mockResolvedValue({ id: 'e1', userId: 'u1' });
      prisma.userEducation.update.mockResolvedValue({ id: 'e1' });
      await service.updateEducation('u1', 'e1', { degree: 'BSc' });
      const arg = prisma.userEducation.update.mock.calls[0][0];
      expect(arg.data).toEqual({ degree: 'BSc' });
    });
  });

  describe('Associated names', () => {
    it('createAssociatedName forwards label + value', async () => {
      prisma.userAssociatedName.create.mockResolvedValue({ id: 'a1' });
      await service.createAssociatedName('u1', { label: 'Maiden', value: 'Ben Ali' });
      expect(prisma.userAssociatedName.create).toHaveBeenCalledWith({
        data: { userId: 'u1', label: 'Maiden', value: 'Ben Ali' },
      });
    });
  });
});