import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@telink/core';
import {
  CreateAssociatedNameDto,
  CreateEducationDto,
  CreateExperienceDto,
  CreateFormationDto,
  CreateHobbyDto,
  CreateInterestDto,
  CreateSkillDto,
  CreateTravelDto,
  UpdateAssociatedNameDto,
  UpdateEducationDto,
  UpdateExperienceDto,
  UpdateFormationDto,
  UpdateHobbyDto,
  UpdateInterestDto,
  UpdateSkillDto,
  UpdateTravelDto,
  CreateServiceDto,
  UpdateServiceDto,
} from './dto/profile';

@Injectable()
export class ProfileItemsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // Generic ownership check
  // ---------------------------------------------------------------------------
  private async ownsRow<T extends { id: string; userId: string }>(
    row: T | null,
    userId: string,
    label: string,
  ): Promise<T> {
    if (!row) throw new NotFoundException(`${label} not found`);
    if (row.userId !== userId) throw new ForbiddenException(`Not your ${label}`);
    return row;
  }

  private async assertNotEntity(userId: string): Promise<void> {
    const roles = await this.prisma.userRole.findMany({
      where: { userId },
      select: { role: true },
    });
    const currentRole = roles.map((r) => r.role)[0];
    const entityRoles = ['organization', 'company', 'government'];
    if (currentRole && entityRoles.includes(currentRole)) {
      throw new ForbiddenException(
        'Entity accounts cannot add work or study entries.',
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Skills
  // ---------------------------------------------------------------------------
  listSkills(userId: string) {
    return this.prisma.userSkill.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  createSkill(userId: string, dto: CreateSkillDto) {
    return this.prisma.userSkill.create({ data: { userId, ...dto } });
  }

  async updateSkill(userId: string, id: string, dto: UpdateSkillDto) {
    const row = await this.prisma.userSkill.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Skill');
    return this.prisma.userSkill.update({ where: { id }, data: dto });
  }

  async deleteSkill(userId: string, id: string) {
    const row = await this.prisma.userSkill.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Skill');
    await this.prisma.userSkill.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Education
  // ---------------------------------------------------------------------------
  listEducation(userId: string) {
    return this.prisma.userEducation.findMany({
      where: { userId },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createEducation(userId: string, dto: CreateEducationDto) {
    await this.assertNotEntity(userId);
    const data: Record<string, unknown> = { userId };
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'startDate' || k === 'endDate') data[k] = new Date(v as string);
      else data[k] = v;
    }
    if (dto.isPrimary !== true) {
      return this.prisma.userEducation.create({ data: data as never });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.userExperience.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      await tx.userEducation.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      const created = await tx.userEducation.create({ data: data as never });
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.create({ data: { userId, role: 'student' } });
      return created;
    });
  }

  async updateEducation(userId: string, id: string, dto: UpdateEducationDto) {
    await this.assertNotEntity(userId);
    const row = await this.prisma.userEducation.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Education');
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'startDate' || k === 'endDate') data[k] = new Date(v as string);
      else data[k] = v;
    }
    if (dto.isPrimary !== true) {
      return this.prisma.userEducation.update({ where: { id }, data: data as never });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.userExperience.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      await tx.userEducation.updateMany({
        where: { userId, isPrimary: true, NOT: { id } },
        data: { isPrimary: false },
      });
      const updated = await tx.userEducation.update({ where: { id }, data: data as never });
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.create({ data: { userId, role: 'student' } });
      return updated;
    });
  }

  async deleteEducation(userId: string, id: string) {
    const row = await this.prisma.userEducation.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Education');
    await this.prisma.userEducation.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Experience
  // ---------------------------------------------------------------------------
  listExperiences(userId: string) {
    return this.prisma.userExperience.findMany({
      where: { userId },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createExperience(userId: string, dto: CreateExperienceDto) {
    await this.assertNotEntity(userId);
    const data: Record<string, unknown> = { userId };
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'startDate' || k === 'endDate') data[k] = new Date(v as string);
      else data[k] = v;
    }
    if (dto.isPrimary !== true) {
      return this.prisma.userExperience.create({ data: data as never });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.userExperience.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      await tx.userEducation.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      const created = await tx.userExperience.create({ data: data as never });
      const newRole =
        dto.role &&
        ['employee', 'freelancer', 'entrepreneur', 'investor'].includes(dto.role)
          ? dto.role
          : 'employee';
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.create({ data: { userId, role: newRole } });
      return created;
    });
  }

  async updateExperience(userId: string, id: string, dto: UpdateExperienceDto) {
    // Entity accounts are allowed to UPDATE their single primary Experience
    // but not CREATE new ones (guard stays on createExperience).
    const row = await this.prisma.userExperience.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Experience');
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'startDate' || k === 'endDate') data[k] = new Date(v as string);
      else data[k] = v;
    }
    if (dto.isPrimary !== true) {
      return this.prisma.userExperience.update({ where: { id }, data: data as never });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.userExperience.updateMany({
        where: { userId, isPrimary: true, NOT: { id } },
        data: { isPrimary: false },
      });
      await tx.userEducation.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
      const updated = await tx.userExperience.update({ where: { id }, data: data as never });

      // Sync UserRole ONLY for personal roles. Entity roles are locked and
      // stay as-is (organization/company/government).
      const rawRole = (dto.role ?? (row as { role?: string } | null)?.role) as
        | string
        | undefined;
      const PERSONAL_ROLES = ['employee', 'freelancer', 'entrepreneur', 'investor'];
      if (rawRole && PERSONAL_ROLES.includes(rawRole)) {
        await tx.userRole.deleteMany({ where: { userId } });
        await tx.userRole.create({ data: { userId, role: rawRole } });
      }
      return updated;
    });
  }

  async deleteExperience(userId: string, id: string) {
    const row = await this.prisma.userExperience.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Experience');
    await this.prisma.userExperience.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Hobbies
  // ---------------------------------------------------------------------------
  listHobbies(userId: string) {
    return this.prisma.userHobby.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  createHobby(userId: string, dto: CreateHobbyDto) {
    return this.prisma.userHobby.create({ data: { userId, name: dto.name } });
  }

  async updateHobby(userId: string, id: string, dto: UpdateHobbyDto) {
    const row = await this.prisma.userHobby.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Hobby');
    return this.prisma.userHobby.update({ where: { id }, data: { name: dto.name } });
  }

  async deleteHobby(userId: string, id: string) {
    const row = await this.prisma.userHobby.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Hobby');
    await this.prisma.userHobby.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Interests
  // ---------------------------------------------------------------------------
  listInterests(userId: string) {
    return this.prisma.userInterest.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  createInterest(userId: string, dto: CreateInterestDto) {
    return this.prisma.userInterest.create({ data: { userId, name: dto.name } });
  }

  async updateInterest(userId: string, id: string, dto: UpdateInterestDto) {
    const row = await this.prisma.userInterest.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Interest');
    return this.prisma.userInterest.update({ where: { id }, data: { name: dto.name } });
  }

  async deleteInterest(userId: string, id: string) {
    const row = await this.prisma.userInterest.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Interest');
    await this.prisma.userInterest.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Travels
  // ---------------------------------------------------------------------------
  listTravels(userId: string) {
    return this.prisma.userTravel.findMany({
      where: { userId },
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    });
  }

  createTravel(userId: string, dto: CreateTravelDto) {
    return this.prisma.userTravel.create({ data: { userId, ...dto } });
  }

  async updateTravel(userId: string, id: string, dto: UpdateTravelDto) {
    const row = await this.prisma.userTravel.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Travel');
    return this.prisma.userTravel.update({ where: { id }, data: dto });
  }

  async deleteTravel(userId: string, id: string) {
    const row = await this.prisma.userTravel.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Travel');
    await this.prisma.userTravel.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Formations
  // ---------------------------------------------------------------------------
  listFormations(userId: string) {
    return this.prisma.userFormation.findMany({
      where: { userId },
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    });
  }

  createFormation(userId: string, dto: CreateFormationDto) {
    return this.prisma.userFormation.create({ data: { userId, ...dto } });
  }

  async updateFormation(userId: string, id: string, dto: UpdateFormationDto) {
    const row = await this.prisma.userFormation.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Formation');
    return this.prisma.userFormation.update({ where: { id }, data: dto });
  }

  async deleteFormation(userId: string, id: string) {
    const row = await this.prisma.userFormation.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Formation');
    await this.prisma.userFormation.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Associated names
  // ---------------------------------------------------------------------------
  listAssociatedNames(userId: string) {
    return this.prisma.userAssociatedName.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  createAssociatedName(userId: string, dto: CreateAssociatedNameDto) {
    return this.prisma.userAssociatedName.create({ data: { userId, ...dto } });
  }

  async updateAssociatedName(userId: string, id: string, dto: UpdateAssociatedNameDto) {
    const row = await this.prisma.userAssociatedName.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Associated name');
    return this.prisma.userAssociatedName.update({ where: { id }, data: dto });
  }

  async deleteAssociatedName(userId: string, id: string) {
    const row = await this.prisma.userAssociatedName.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Associated name');
    await this.prisma.userAssociatedName.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Services
  // ---------------------------------------------------------------------------
  async listServices(userId: string) {
    const rows = await this.prisma.userService.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(this.serializeService);
  }

  async createService(userId: string, dto: CreateServiceDto) {
    const data: Record<string, unknown> = {
      userId,
      title: dto.title,
      serviceType: dto.serviceType,
    };
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.location !== undefined) data.location = dto.location;
    if (dto.timeFrom !== undefined) data.timeFrom = dto.timeFrom;
    if (dto.timeTo !== undefined) data.timeTo = dto.timeTo;
    if (dto.limitations !== undefined) data.limitations = dto.limitations;
    if (dto.isFree !== undefined) data.isFree = dto.isFree;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.currency !== undefined) data.currency = dto.currency.toUpperCase();

    const row = await this.prisma.userService.create({ data: data as never });
    return this.serializeService(row);
  }

  async updateService(userId: string, id: string, dto: UpdateServiceDto) {
    const row = await this.prisma.userService.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Service');
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'currency') data[k] = String(v).toUpperCase();
      else data[k] = v;
    }
    const updated = await this.prisma.userService.update({
      where: { id },
      data: data as never,
    });
    return this.serializeService(updated);
  }

  async deleteService(userId: string, id: string) {
    const row = await this.prisma.userService.findUnique({ where: { id } });
    await this.ownsRow(row, userId, 'Service');
    await this.prisma.userService.delete({ where: { id } });
  }

  private serializeService(row: any) {
    if (!row) return row;
    return {
      ...row,
      price: row.price != null ? Number(row.price) : null,
    };
  }
}