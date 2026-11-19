import { Injectable } from '@nestjs/common';
import { PrismaService, BizErr, MedicalCryptoService } from '@telink/core';
import { UpdateProfileDto } from './dto';

const RESERVED_USERNAMES = new Set([
  'admin', 'support', 'telink', 'api', 'help', 'root', 'system',
]);

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly medicalCrypto: MedicalCryptoService,
  ) {}

  async usernameAvailable(name: string): Promise<boolean> {
    const normalized = (name ?? '').trim().toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(normalized)) return false;
    if (RESERVED_USERNAMES.has(normalized)) return false;
    const existing = await this.prisma.profile.findFirst({
      where: { username: normalized },
      select: { userId: true },
    });
    return !existing;
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');
    return { user: this.publicUser(user), profile: user.profile };
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!existing) throw BizErr.NotFound('Profile');

    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      if (k === 'dateOfBirth') {
        data[k] = new Date(v as string);
      } else {
        data[k] = v;
      }
    }

    if ('username' in data) {
      const newUsername = data.username as string | null;
      const isChange = newUsername !== existing.username;
      if (!isChange) {
        delete data.username;
      } else {
        if (existing.usernameChangedAt) {
          const cooldownEnds = new Date(
            existing.usernameChangedAt.getTime() + 60 * 24 * 60 * 60 * 1000,
          );
          if (cooldownEnds > new Date()) {
            throw BizErr.Conflict(
              `Username can be changed again on ${cooldownEnds.toISOString().slice(0, 10)}`,
            );
          }
        }
        if (newUsername !== null && RESERVED_USERNAMES.has(newUsername)) {
          throw BizErr.Conflict('this username is reserved');
        }
        data.usernameChangedAt = new Date();
      }
    }

    try {
      const profile = await this.prisma.profile.update({
        where: { userId },
        data,
      });
      return { profile };
    } catch (e) {
      if ((e as { code?: string })?.code === 'P2002') {
        throw BizErr.Conflict('username already taken');
      }
      throw e;
    }
  }

  /**
   * GET /users/:id — public view.
   *
   * Owner and admin see the full record.
   * Everyone else gets a version filtered through the target user's
   * UserPrivacyPrefs. Absent prefs row = permissive defaults
   * (showPhone=true, showEmail=true, showLocation=true).
   */
  async getPublic(
    userId: string,
    viewerId?: string,
    viewerRole?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');

    const isOwner = viewerId === userId;
    const isAdmin = viewerRole === 'admin' || viewerRole === 'super_admin';
    if (isOwner || isAdmin) {
      return {
        user: this.publicUser(user),
        profile: user.profile,
      };
    }

    // Non-owner: enforce privacy prefs.
    const prefs = await this.prisma.userPrivacyPrefs.findUnique({
      where: { userId },
    });
    const showPhone = prefs?.showPhone ?? true;
    const showEmail = prefs?.showEmail ?? true;
    const showLocation = prefs?.showLocation ?? true;

    const baseUser = this.publicUser(user);
    const maskedUser: Record<string, unknown> = {
      id: baseUser.id,
      emailVerified: baseUser.emailVerified,
      status: baseUser.status,
      createdAt: baseUser.createdAt,
    };
    // Account phone/email NEVER exposed publicly. The public profile only
    // shows user-set display fields (below). This eliminates the credential
    // leak that showed account login identifiers on stranger profiles.

    const maskedProfile = user.profile
      ? (() => {
          const {
            sexe: _sexe,
            medicalVisibility: _mv,
            usernameChangedAt: _uca,
            ...rest
          } = user.profile as Record<string, unknown>;
          return {
            ...rest,
            ...(showLocation
              ? {}
              : {
                  city: null,
                  country: null,
                  address: null,
                  lat: null,
                  lng: null,
                }),
            // Display fields gated by their matching prefs. If user left the
            // field empty, it's null in DB → mobile hides the row.
            ...(showPhone ? {} : { displayPhone: null }),
            ...(showEmail ? {} : { displayEmail: null }),
          };
        })()
      : null;

    // Public medical fields (only what the owner marked public).
    let publicMedical: Record<string, unknown> | undefined;
    try {
      const vis =
        (user.profile?.medicalVisibility as Record<string, string> | null) ??
        {};
      const bloodIsPublic = (vis['blood'] ?? 'public') === 'public';
      const allergiesIsPublic = vis['allergies'] === 'public';
      const weightIsPublic = vis['weight'] === 'public';
      const heightIsPublic = vis['height'] === 'public';
      const donorIsPublic = vis['organDonor'] === 'public';
      const enNameIsPublic = vis['emergencyName'] === 'public';
      const enPhoneIsPublic = vis['emergencyPhone'] === 'public';
      const enRelIsPublic = vis['emergencyRelation'] === 'public';

      const anyPublic =
        bloodIsPublic ||
        allergiesIsPublic ||
        weightIsPublic ||
        heightIsPublic ||
        donorIsPublic ||
        enNameIsPublic ||
        enPhoneIsPublic ||
        enRelIsPublic;

      if (anyPublic) {
        const med = await this.prisma.userMedical.findUnique({
          where: { userId },
        });
        if (med) {
          const m: Record<string, unknown> = {};
          if (bloodIsPublic) {
            const v = this.medicalCrypto.decrypt(med.bloodEnc);
            if (v) m.bloodType = v;
          }
          if (allergiesIsPublic) {
            const v = this.medicalCrypto.decrypt(med.allergiesEnc);
            if (v) m.allergies = v;
          }
          if (weightIsPublic) {
            const v = this.medicalCrypto.decrypt(med.weightEnc);
            if (v) m.weight = v;
          }
          if (heightIsPublic) {
            const v = this.medicalCrypto.decrypt(med.heightEnc);
            if (v) m.height = v;
          }
          if (donorIsPublic) m.organDonor = med.organDonor;
          if (enNameIsPublic) {
            const v = this.medicalCrypto.decrypt(med.emergencyNameEnc);
            if (v) m.emergencyContactName = v;
          }
          if (enPhoneIsPublic) {
            const v = this.medicalCrypto.decrypt(med.emergencyPhoneEnc);
            if (v) m.emergencyContactPhone = v;
          }
          if (enRelIsPublic) {
            const v = this.medicalCrypto.decrypt(med.emergencyRelationEnc);
            if (v) m.emergencyContactRelation = v;
          }
          if (Object.keys(m).length > 0) publicMedical = m;
        }
      }
    } catch {
      // Never block the public response on a decrypt failure.
    }

    if (maskedProfile && publicMedical) {
      (maskedProfile as Record<string, unknown>).medical = publicMedical;
    }

    return { user: maskedUser, profile: maskedProfile };
  }

  private publicUser(u: {
    id: string;
    phone: string;
    email: string;
    emailVerified: boolean;
    status: string;
    createdAt: Date;
  }) {
    return {
      id: u.id,
      phone: u.phone,
      email: u.email,
      emailVerified: u.emailVerified,
      status: u.status,
      createdAt: u.createdAt,
    };
  }
}