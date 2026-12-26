import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService, MedicalCryptoService } from '@telink/core';
import { ProfileCompletionService } from './profile-completion.service';
import { AuthService } from '@telink/modules/auth';
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly medicalCrypto: MedicalCryptoService,
    private readonly completion: ProfileCompletionService,
    private readonly auth: AuthService,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        medical: { select: { userId: true } },
        callSmsPrefs: true,
        privacyPrefs: true,
        notificationPrefs: true,
        skills: { orderBy: { createdAt: 'asc' } },
        education: { orderBy: { startDate: 'desc' } },
        experiences: { orderBy: { startDate: 'desc' } },
        hobbies: { orderBy: { createdAt: 'asc' } },
        interests: { orderBy: { createdAt: 'asc' } },
        travels: { orderBy: { year: 'desc' } },
        formations: { orderBy: { year: 'desc' } },
        associatedNames: { orderBy: { createdAt: 'asc' } },
        services: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    return {
      user: this.safeUser(user),
      profile: user.profile,
      hasMedical: user.medical != null,
      callSmsPrefs: user.callSmsPrefs,
      privacyPrefs: user.privacyPrefs,
      notificationPrefs: user.notificationPrefs,
      skills: user.skills,
      education: user.education,
      experiences: user.experiences,
      hobbies: user.hobbies,
      interests: user.interests,
      travels: user.travels,
      formations: user.formations,
      associatedNames: user.associatedNames,
      services: (user.services ?? []).map((s: any) => ({
        ...s,
        price: s.price != null ? Number(s.price) : null,
      })),
    };
  }

  async getCompletion(userId: string) {
    return this.completion.compute(userId);
  }

  async complete(
    userId: string,
    dto: { firstName: string; lastName: string; role: string; jobTitle: string },
    sessionId: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.profile?.profileCompleted) {
      throw new ConflictException('Profile is already complete');
    }

    const role = await this.prisma.roleCatalog.findUnique({
      where: { key: dto.role },
    });
    if (!role || !role.active) {
      throw new BadRequestException(`Invalid role: ${dto.role}`);
    }
    const jt = dto.jobTitle.trim();
    const jtLower = jt.toLowerCase();
    // Search preferred label (exact + case-insensitive) OR altLabels array
    // OR the precomputed searchText column (contains preferred + alt labels).
    const jobTitle = await this.prisma.jobTitle.findFirst({
      where: {
        OR: [
          { preferred: jt },
          { preferred: { equals: jt, mode: 'insensitive' } },
          { altLabels: { has: jt } },
          { searchText: { contains: jtLower } },
        ],
      },
    });
    if (!jobTitle) {
      throw new BadRequestException(`Unknown job title: ${dto.jobTitle}`);
    }

          const username = await this.generateUniqueUsername(
      dto.firstName,
      dto.lastName,
    );
    await this.prisma.$transaction(async (tx) => {
      await tx.profile.update({
        where: { userId },
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          role: dto.role,
          jobTitle: jobTitle.preferred,
          username,
          profileCompleted: true,
        },
      });

      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.create({ data: { userId, role: dto.role } });

           // Create a primary education or experience row based on role.
      // personal_use gets neither — it's a non-professional account type.
      if (dto.role === 'student') {
        await tx.userEducation.create({
          data: { userId, school: '', isPrimary: true },
        });
      } else if (
        ['employee', 'freelancer', 'entrepreneur', 'investor', 'organization', 'company', 'government'].includes(dto.role)
      ) {
        await tx.userExperience.create({
          data: {
            userId,
            jobTitle: jobTitle.preferred,
            companyName: '',
            role: dto.role,
            isPrimary: true,
          },
        });
      }
      // personal_use: no education or experience row created
    });

    return this.auth.reissueAccessTokenForSession(userId, sessionId);
  }

    private async generateUniqueUsername(
    firstName: string,
    lastName: string,
  ): Promise<string> {
    const RESERVED = new Set([
      'admin', 'support', 'telink', 'api', 'help', 'root', 'system',
    ]);
    const random = () => 'user_' + Math.random().toString(36).slice(2, 8);
    const normalize = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '');

    let base = [normalize(firstName), normalize(lastName)]
      .filter(Boolean)
      .join('_')
      .slice(0, 30);
    if (base.length < 3 || RESERVED.has(base)) base = random();

    let candidate = base;
    let suffix = 0;
    while (true) {
      const taken =
        (await this.prisma.profile.findFirst({
          where: { username: candidate },
          select: { userId: true },
        })) !== null;
      if (!taken && !RESERVED.has(candidate)) return candidate;
      suffix++;
      if (suffix > 999) {
        candidate = random();
        suffix = 0;
        continue;
      }
      const maxBase = 30 - String(suffix).length - 1;
      candidate = base.slice(0, maxBase) + '_' + suffix;
    }
  }


  private safeUser(u: {
    id: string;
    phone: string;
    email: string;
    emailVerified: boolean;
    role: string;
    status: string;
    createdAt: Date;
  }) {
    return {
      id: u.id,
      phone: u.phone,
      email: u.email,
      emailVerified: u.emailVerified,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    };
  }
}
