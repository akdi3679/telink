import { Injectable } from '@nestjs/common';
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
    const [
      profile,
      medical,
      earnings,
      prefsCount,
      skillsCount,
      eduCount,
      expCount,
      hobCount,
      intCount,
      trvCount,
      frmCount,
      assocCount,
    ] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.userMedical.findUnique({ where: { userId } }),
      this.prisma.userEarnings.findUnique({ where: { userId } }),
      this.countPrefs(userId),
      this.prisma.userSkill.count({ where: { userId } }),
      this.prisma.userEducation.count({ where: { userId } }),
      this.prisma.userExperience.count({ where: { userId } }),
      this.prisma.userHobby.count({ where: { userId } }),
      this.prisma.userInterest.count({ where: { userId } }),
      this.prisma.userTravel.count({ where: { userId } }),
      this.prisma.userFormation.count({ where: { userId } }),
      this.prisma.userAssociatedName.count({ where: { userId } }),
    ]);

    const sections: CompletionSection[] = [
      this.baseSection(profile as Record<string, unknown> | null),
      this.medicalSection(medical as Record<string, unknown> | null),
      this.singleSection('earnings', 'Earnings', (earnings as { hourlyRate?: unknown } | null)?.hourlyRate != null),
      this.countSection('skills', 'Skills', skillsCount),
      this.countSection('education', 'Education', eduCount),
      this.countSection('experience', 'Experience', expCount),
      this.countSection('hobbies', 'Hobbies', hobCount),
      this.countSection('interests', 'Interests', intCount),
      this.countSection('travels', 'Travels', trvCount),
      this.countSection('formations', 'Formations', frmCount),
      this.countSection('associated-names', 'Associated names', assocCount),
      this.singleSection('preferences', 'Preferences', prefsCount > 0),
    ];

    const sum = sections.reduce((a, s) => a + s.filled / s.total, 0);
    const percent = Math.round((sum / sections.length) * 100);
    return { percent, sections };
  }

  private async countPrefs(userId: string): Promise<number> {
    const [a, b, c] = await Promise.all([
      this.prisma.userCallSmsPrefs.findUnique({ where: { userId } }),
      this.prisma.userPrivacyPrefs.findUnique({ where: { userId } }),
      this.prisma.userNotificationPrefs.findUnique({ where: { userId } }),
    ]);
    return (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0);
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
    return { key: 'base', label: 'Basic profile', filled, total: fields.length, missing };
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

  private countSection(
    key: string,
    label: string,
    n: number,
  ): CompletionSection {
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