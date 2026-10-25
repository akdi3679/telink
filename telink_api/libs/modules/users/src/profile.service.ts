import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService, MedicalCryptoService } from '@telink/core';
import { ProfileCompletionService } from './profile-completion.service';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly medicalCrypto: MedicalCryptoService,
    private readonly completion: ProfileCompletionService,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        medical: { select: { userId: true } },
        earnings: true,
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
      earnings: user.earnings
        ? {
            ...user.earnings,
            hourlyRate:
              user.earnings.hourlyRate != null
                ? Number(user.earnings.hourlyRate)
                : null,
          }
        : null,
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