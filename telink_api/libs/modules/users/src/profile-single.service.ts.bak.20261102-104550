import { Injectable } from '@nestjs/common';
import { MedicalCryptoService, PrismaService } from '@telink/core';
import {
  UpdateCallSmsPrefsDto,
  UpdateEarningsDto,
  UpdateMedicalDto,
  UpdateNotificationPrefsDto,
  UpdatePrivacyPrefsDto,
} from './dto/profile';

/**
 * ProfileSingleService — one-row-per-user entities.
 *
 * Medical: AES-256-GCM encrypted at rest. `null` input clears the field.
 * Earnings / preferences: plain upsert. Missing row returns defaults.
 */
@Injectable()
export class ProfileSingleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly medicalCrypto: MedicalCryptoService,
  ) {}

  // ---------------------------------------------------------------------------
  // Medical
  // ---------------------------------------------------------------------------
  async getMedical(userId: string) {
    const [row, profile] = await Promise.all([
      this.prisma.userMedical.findUnique({ where: { userId } }),
      this.prisma.profile.findUnique({
        where: { userId },
        select: { medicalVisibility: true },
      }),
    ]);

    const visibility = this.applyVisibilityDefaults(
      (profile?.medicalVisibility as Record<string, string> | null) ?? {},
    );

    if (!row) {
      return {
        problem: null,
        note: null,
        allergies: null,
        treatment: null,
        blood: null,
        weight: null,
        height: null,
        emergencyContactName: null,
        emergencyContactPhone: null,
        emergencyContactRelation: null,
        organDonor: false,
        visibility,
      };
    }

    return {
      problem: this.medicalCrypto.decrypt(row.problemEnc),
      note: this.medicalCrypto.decrypt(row.noteEnc),
      allergies: this.medicalCrypto.decrypt(row.allergiesEnc),
      treatment: this.medicalCrypto.decrypt(row.treatmentEnc),
      blood: this.medicalCrypto.decrypt(row.bloodEnc),
      weight: this.medicalCrypto.decrypt(row.weightEnc),
      height: this.medicalCrypto.decrypt(row.heightEnc),
      emergencyContactName: this.medicalCrypto.decrypt(row.emergencyNameEnc),
      emergencyContactPhone: this.medicalCrypto.decrypt(row.emergencyPhoneEnc),
      emergencyContactRelation: this.medicalCrypto.decrypt(
        row.emergencyRelationEnc,
      ),
      organDonor: row.organDonor,
      visibility,
    };
  }

  private applyVisibilityDefaults(
    stored: Record<string, string>,
  ): Record<string, string> {
    const defaults: Record<string, string> = {
      blood: 'public',
      organDonor: 'private',
      allergies: 'private',
      emergencyName: 'private',
      emergencyPhone: 'private',
      emergencyRelation: 'private',
      weight: 'private',
      height: 'private',
    };
    const merged = { ...defaults };
    for (const k of Object.keys(defaults)) {
      if (stored[k] === 'public' || stored[k] === 'private') {
        merged[k] = stored[k];
      }
    }
    return merged;
  }

  async upsertMedical(userId: string, dto: UpdateMedicalDto) {
    const data: Record<string, unknown> = {};
    if (dto.problem !== undefined)
      data.problemEnc = this.medicalCrypto.encrypt(dto.problem);
    if (dto.note !== undefined)
      data.noteEnc = this.medicalCrypto.encrypt(dto.note);
    if (dto.allergies !== undefined)
      data.allergiesEnc = this.medicalCrypto.encrypt(dto.allergies);
    if (dto.treatment !== undefined)
      data.treatmentEnc = this.medicalCrypto.encrypt(dto.treatment);
    if (dto.blood !== undefined)
      data.bloodEnc = this.medicalCrypto.encrypt(dto.blood);
    if (dto.weight !== undefined)
      data.weightEnc = this.medicalCrypto.encrypt(dto.weight);
    if (dto.height !== undefined)
      data.heightEnc = this.medicalCrypto.encrypt(dto.height);
    if (dto.emergencyContactName !== undefined)
      data.emergencyNameEnc = this.medicalCrypto.encrypt(dto.emergencyContactName);
    if (dto.emergencyContactPhone !== undefined)
      data.emergencyPhoneEnc = this.medicalCrypto.encrypt(dto.emergencyContactPhone);
    if (dto.emergencyContactRelation !== undefined)
      data.emergencyRelationEnc = this.medicalCrypto.encrypt(
        dto.emergencyContactRelation,
      );
    if (dto.organDonor !== undefined) data.organDonor = dto.organDonor;

    await this.prisma.userMedical.upsert({
      where: { userId },
      create: { userId, ...data } as never,
      update: data as never,
    });

    // Merge visibility into Profile.medicalVisibility (only what was provided).
    if (dto.visibility) {
      const existing = await this.prisma.profile.findUnique({
        where: { userId },
        select: { medicalVisibility: true },
      });
      const current =
        (existing?.medicalVisibility as Record<string, string> | null) ?? {};
      const merged: Record<string, string> = { ...current };
      for (const [k, v] of Object.entries(dto.visibility)) {
        if (v === 'public' || v === 'private') merged[k] = v;
      }
      await this.prisma.profile.update({
        where: { userId },
        data: { medicalVisibility: merged },
      });
    }

    return this.getMedical(userId);
  }

  // ---------------------------------------------------------------------------
  // Earnings
  // ---------------------------------------------------------------------------
  async getEarnings(userId: string) {
    const row = await this.prisma.userEarnings.findUnique({ where: { userId } });
    return {
      hourlyRate: row?.hourlyRate != null ? Number(row.hourlyRate) : null,
      currency: row?.currency ?? 'TND',
    };
  }

  async upsertEarnings(userId: string, dto: UpdateEarningsDto) {
    const data: Record<string, unknown> = {};
    if (dto.hourlyRate !== undefined) data.hourlyRate = dto.hourlyRate;
    if (dto.currency !== undefined) data.currency = dto.currency.toUpperCase();
    await this.prisma.userEarnings.upsert({
      where: { userId },
      create: { userId, ...data } as never,
      update: data as never,
    });
    return this.getEarnings(userId);
  }

  // ---------------------------------------------------------------------------
  // Call & SMS preferences
  // ---------------------------------------------------------------------------
  async getCallSmsPrefs(userId: string) {
    const row = await this.prisma.userCallSmsPrefs.findUnique({
      where: { userId },
    });
    return {
      callSound: row?.callSound ?? null,
      smsSound: row?.smsSound ?? null,
      instantMessage: row?.instantMessage ?? true,
      customRingtone: row?.customRingtone ?? null,
      customSmsTone: row?.customSmsTone ?? null,
    };
  }

  async upsertCallSmsPrefs(userId: string, dto: UpdateCallSmsPrefsDto) {
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v !== undefined) data[k] = v;
    }
    await this.prisma.userCallSmsPrefs.upsert({
      where: { userId },
      create: { userId, ...data } as never,
      update: data as never,
    });
    return this.getCallSmsPrefs(userId);
  }

  // ---------------------------------------------------------------------------
  // Privacy preferences
  // ---------------------------------------------------------------------------
  async getPrivacyPrefs(userId: string) {
    const row = await this.prisma.userPrivacyPrefs.findUnique({
      where: { userId },
    });
    return {
      showPhone: row?.showPhone ?? true,
      showEmail: row?.showEmail ?? true,
      showLocation: row?.showLocation ?? true,
      showOnlineStatus: row?.showOnlineStatus ?? true,
      showVisitorCount: row?.showVisitorCount ?? true,
      allowMessagesFrom: row?.allowMessagesFrom ?? 'everyone',
      allowFollowsFrom: row?.allowFollowsFrom ?? 'everyone',
    };
  }

  async upsertPrivacyPrefs(userId: string, dto: UpdatePrivacyPrefsDto) {
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v !== undefined) data[k] = v;
    }
    await this.prisma.userPrivacyPrefs.upsert({
      where: { userId },
      create: { userId, ...data } as never,
      update: data as never,
    });
    return this.getPrivacyPrefs(userId);
  }

  // ---------------------------------------------------------------------------
  // Notification preferences
  // ---------------------------------------------------------------------------
  async getNotificationPrefs(userId: string) {
    const row = await this.prisma.userNotificationPrefs.findUnique({
      where: { userId },
    });
    return {
      pushEnabled: row?.pushEnabled ?? true,
      emailEnabled: row?.emailEnabled ?? true,
      inAppEnabled: row?.inAppEnabled ?? true,
      newFollower: row?.newFollower ?? true,
      newMessage: row?.newMessage ?? true,
      newComment: row?.newComment ?? true,
      jobAlerts: row?.jobAlerts ?? true,
      newsDigest: row?.newsDigest ?? true,
    };
  }

  async upsertNotificationPrefs(userId: string, dto: UpdateNotificationPrefsDto) {
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v !== undefined) data[k] = v;
    }
    await this.prisma.userNotificationPrefs.upsert({
      where: { userId },
      create: { userId, ...data } as never,
      update: data as never,
    });
    return this.getNotificationPrefs(userId);
  }
}