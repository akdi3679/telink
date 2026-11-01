import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '@telink/core';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async getForUser(userId: string) {
    const [catalog, current] = await Promise.all([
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

    const activeKeys = new Set(catalog.map((c) => c.key));
    const currentKeys = current
      .map((r) => r.role)
      .filter((k) => activeKeys.has(k));

    const entityKeys = new Set(
      catalog.filter((c) => c.category === 'entity').map((c) => c.key),
    );
    const locked = currentKeys.some((k) => entityKeys.has(k));

    return { catalog, current: currentKeys, locked };
  }

  async setForUser(userId: string, newRoles: string[]) {
    if (!Array.isArray(newRoles) || newRoles.length === 0) {
      throw new BadRequestException('At least one role is required');
    }

    const [catalog, current] = await Promise.all([
      this.prisma.roleCatalog.findMany({
        where: { active: true },
        select: { key: true, category: true },
      }),
      this.prisma.userRole.findMany({
        where: { userId },
        select: { role: true },
      }),
    ]);

    const entityKeys = new Set(
      catalog.filter((c) => c.category === 'entity').map((c) => c.key),
    );
    const currentKeys = current.map((r) => r.role);

    // Lock rule: once you hold any entity role, roles are frozen forever.
    // Personal -> entity transition is allowed one time; after that no change.
    if (currentKeys.some((k) => entityKeys.has(k))) {
      throw new ConflictException(
        'Entity roles cannot be changed. Contact support if this is wrong.',
      );
    }

    const validKeys = new Set(catalog.map((c) => c.key));
    const invalid = newRoles.filter((k) => !validKeys.has(k));
    if (invalid.length > 0) {
      throw new BadRequestException(
        `Invalid role(s): ${invalid.join(', ')}`,
      );
    }

    const unique = Array.from(new Set(newRoles));

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId } }),
      this.prisma.userRole.createMany({
        data: unique.map((role) => ({ userId, role })),
        skipDuplicates: true,
      }),
    ]);

    return this.getForUser(userId);
  }
}