import { Injectable } from '@nestjs/common';
import { PrismaService, BizErr } from '@telink/core';
import { UpdateProfileDto } from './dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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

    const profile = await this.prisma.profile.update({
      where: { userId },
      data,
    });
    return { profile };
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
    if (showPhone) maskedUser.phone = baseUser.phone;
    if (showEmail) maskedUser.email = baseUser.email;

    const maskedProfile = user.profile
      ? (() => {
          const {
            sexe: _sexe,
            medicalVisibility: _mv,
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
          };
        })()
      : null;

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