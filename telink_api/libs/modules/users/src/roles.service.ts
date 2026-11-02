import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '@telink/core';

export interface RoleCatalogEntry {
  key: string;
  label: string;
  category: string;
  sortOrder: number;
}

export interface RolesState {
  catalog: RoleCatalogEntry[];
  current: string | null;
  category: string | null;
  locked: boolean;
}

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async getForUser(userId: string): Promise<RolesState> {
    const [allCatalog, currentRows] = await Promise.all([
      this.prisma.roleCatalog.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        select: { key: true, label: true, category: true, sortOrder: true },
      }),
      this.prisma.userRole.findMany({
        where: { userId },
        select: { role: true },
      }),
    ]);

    const activeKeys = new Set(allCatalog.map((r) => r.key));
    const currentRole =
      currentRows.map((r) => r.role).find((k) => activeKeys.has(k)) ?? null;

    const currentCategory = currentRole
      ? allCatalog.find((c) => c.key === currentRole)?.category ?? null
      : null;

    const visibleCatalog = currentCategory
      ? allCatalog.filter((c) => c.category === currentCategory)
      : allCatalog;

    const locked = currentCategory === 'entity';

    return {
      catalog: visibleCatalog,
      current: currentRole,
      category: currentCategory,
      locked,
    };
  }

  async setForUser(userId: string, newRole: string): Promise<RolesState> {
    if (!newRole || !newRole.trim()) {
      throw new BadRequestException('A role is required');
    }

    const [allCatalog, currentRows] = await Promise.all([
      this.prisma.roleCatalog.findMany({
        where: { active: true },
        select: { key: true, category: true },
      }),
      this.prisma.userRole.findMany({
        where: { userId },
        select: { role: true },
      }),
    ]);

    const activeKeys = new Set(allCatalog.map((r) => r.key));
    const currentRole =
      currentRows.map((r) => r.role).find((k) => activeKeys.has(k)) ?? null;
    const currentCategory = currentRole
      ? allCatalog.find((c) => c.key === currentRole)?.category ?? null
      : null;

    if (currentCategory === 'entity') {
      throw new ConflictException(
        'Entity account type is locked. Contact support if this is wrong.',
      );
    }

    const newEntry = allCatalog.find((c) => c.key === newRole);
    if (!newEntry) {
      throw new BadRequestException(`Invalid role: ${newRole}`);
    }

    if (currentCategory && newEntry.category !== currentCategory) {
      throw new ConflictException(
        `Cannot switch from ${currentCategory} to ${newEntry.category} account type. ` +
          'Account type is decided at signup and cannot be changed.',
      );
    }

    const ops: any[] = [
      this.prisma.userRole.deleteMany({ where: { userId } }),
      this.prisma.userRole.create({ data: { userId, role: newRole } }),
    ];
    if (newRole === 'personal_use') {
      ops.push(
        this.prisma.userExperience.updateMany({
          where: { userId },
          data: { isPrimary: false },
        }),
        this.prisma.userEducation.updateMany({
          where: { userId },
          data: { isPrimary: false },
        }),
      );
    }
    await this.prisma.$transaction(ops);

    return this.getForUser(userId);
  }
}