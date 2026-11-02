import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@telink/core';

export interface CompletionSection {
  key: string;
  label: string;
  filled: number;
  total: number;
  missing: string[];
}

export interface CompletionResult {
  percent: number;
  sections: CompletionSection[];
}

@Injectable()
export class ProfileCompletionService {
  constructor(private readonly prisma: PrismaService) {}

  async compute(userId: string): Promise<CompletionResult> {
    // Single round-trip. Fetch the user plus every relation we count.
    // We only select `id` from the list relations to keep payload small.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        medical: true,
        earnings: true,
        callSmsPrefs: true,
        privacyPrefs: true,
        notificationPrefs: true,
        skills: { select: { id: true } },
        education: { select: { id: true } },
        experiences: { select: { id: true } },
        hobbies: { select: { id: true } },
        interests: { select: { id: true } },
        travels: { select: { id: true } },
        formations: { select: { id: true } },
        associatedNames: { select: { id: true } },
        services: { select: { id: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const prefsCount =
      (user.callSmsPrefs ? 1 : 0) +
      (user.privacyPrefs ? 1 : 0) +
      (user.notificationPrefs ? 1 : 0);

    const sections: CompletionSection[] = [
      this.baseSection(user.profile as Record<string, unknown> | null),
      this.medicalSection(user.medical as Record<string, unknown> | null),
      this.singleSection(
        'earnings',
        'Earnings',
        (user.earnings as { hourlyRate?: unknown } | null)?.hourlyRate != null,
      ),
      this.countSection('skills', 'Skills', user.skills.length),
      this.countSection('education', 'Education', user.education.length),
      this.countSection('experience', 'Experience', user.experiences.length),
      this.countSection('hobbies', 'Hobbies', user.hobbies.length),
      this.countSection('interests', 'Interests', user.interests.length),
      this.countSection('travels', 'Travels', user.travels.length),
      this.countSection('formations', 'Formations', user.formations.length),
      this.countSection(
        'associated-names',
        'Associated names',
        user.associatedNames.length,
      ),
      this.countSection('services', 'Services', user.services.length),
      this.singleSection('preferences', 'Preferences', prefsCount > 0),
    ];

    const sum = sections.reduce((a, s) => a + s.filled / s.total, 0);
    const percent = Math.round((sum / sections.length) * 100);
    return { percent, sections };
  }

  private baseSection(p: Record<string, unknown> | null): CompletionSection {
    const fields = [
      'firstName',
      'lastName',
      'role',
      'jobTitle',
      'headline',
      'bio',
      'workTitle',
      'workCompany',
      'city',
      'country',
      'photoUrl',
      'bannerUrl',
      'timeOfWeek',
      'dateOfBirth',
    ];
    let filled = 0;
    const missing: string[] = [];
    for (const f of fields) {
      const v = p ? p[f] : undefined;
      const isFilled = Array.isArray(v)
        ? v.length > 0
        : v != null && v !== '';
      if (isFilled) filled += 1;
      else missing.push(f);
    }
    return {
      key: 'base',
      label: 'Basic profile',
      filled,
      total: fields.length,
      missing,
    };
  }

  private medicalSection(
    m: Record<string, unknown> | null,
  ): CompletionSection {
    const core = [
      'bloodEnc',
      'weightEnc',
      'heightEnc',
      'emergencyNameEnc',
      'emergencyPhoneEnc',
      'emergencyRelationEnc',
    ];
    const all = [
      ...core,
      'problemEnc',
      'noteEnc',
      'allergiesEnc',
      'treatmentEnc',
    ];
    const present = core.filter((f) => m && Boolean(m[f])).length;
    const missing = all.filter((f) => !(m && m[f]));
    return {
      key: 'medical',
      label: 'Medical info',
      filled: present >= 3 ? 1 : 0,
      total: 1,
      missing,
    };
  }

  private countSection(key: string, label: string, n: number): CompletionSection {
    return {
      key,
      label,
      filled: n > 0 ? 1 : 0,
      total: 1,
      missing: n > 0 ? [] : [`add at least one ${label.toLowerCase()}`],
    };
  }

  private singleSection(
    key: string,
    label: string,
    ok: boolean,
  ): CompletionSection {
    return {
      key,
      label,
      filled: ok ? 1 : 0,
      total: 1,
      missing: ok ? [] : [`set ${label.toLowerCase()}`],
    };
  }
}