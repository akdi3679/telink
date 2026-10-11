# Bundle  2026-10-11 22:20:57Z

Root: C:\Users\user\Desktop\telinke

## FILE: telink_api/prisma/schema.prisma  (6875 bytes)
```prisma
// Telink Prisma schema.

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  phone         String   @unique
  email         String   @unique
  emailVerified Boolean  @default(false) @map("email_verified")
  passwordHash  String   @map("password_hash")
  role          String   @default("user")
  status        String   @default("active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  profile  Profile?
  sessions Session[]
  passkeys PasskeyCredential[]
  recoveryCodes RecoveryCode[]
  securityQuestions SecurityQuestion[]

  @@map("users")
}

model Profile {
  userId        String   @id @map("user_id") @db.Uuid
  firstName     String   @map("first_name")
  lastName      String   @map("last_name")
  role          String
  jobTitle      String   @map("job_title")
  headline      String?
  bio           String?
  workTitle     String?  @map("work_title")
  workCompany   String?  @map("work_company")
  city          String?
  country       String?
  photoUrl      String?  @map("photo_url")
  bannerUrl     String?  @map("banner_url")
  languages     String[] @default([])
  categories    String[] @default([])
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("profiles")
}

model PendingSignup {
  id         String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  phone      String
  email      String
  codeHash   String    @map("code_hash")
  attempts   Int       @default(0)
  expiresAt  DateTime  @map("expires_at")
  verifiedAt DateTime? @map("verified_at")
  createdAt  DateTime  @default(now()) @map("created_at")

  @@index([phone])
  @@index([email])
  @@index([expiresAt])
  @@map("pending_signups")
}

model Session {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId        String    @map("user_id") @db.Uuid
  deviceId      String?   @map("device_id")
  ip            String?
  userAgent     String?   @map("user_agent")
  geoCity       String?   @map("geo_city")
  geoCountry    String?   @map("geo_country")
  geoLat        Decimal?  @map("geo_lat") @db.Decimal(9, 6)
  geoLng        Decimal?  @map("geo_lng") @db.Decimal(9, 6)
  geoSource     String?   @map("geo_source") // ip | none
  dpopPublicKeyJwk Json? @map("dpop_public_key_jwk")
  lastSeenAt    DateTime  @default(now()) @map("last_seen_at")
  expiresAt     DateTime  @map("expires_at")
  revokedAt     DateTime? @map("revoked_at")
  revokedReason String?   @map("revoked_reason")
  createdAt     DateTime  @default(now()) @map("created_at")

  user   User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokens RefreshToken[]

  @@index([userId])
  @@index([expiresAt])
  @@map("sessions")
}

model RefreshToken {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  sessionId    String    @map("session_id") @db.Uuid
  tokenHash    String    @unique @map("token_hash")
  usedAt       DateTime? @map("used_at")
  replacedById String?   @map("replaced_by_id") @db.Uuid
  expiresAt    DateTime  @map("expires_at")
  createdAt    DateTime  @default(now()) @map("created_at")

  session Session @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@index([sessionId])
  @@index([expiresAt])
  @@map("refresh_tokens")
}

model SecurityEvent {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String?  @map("user_id") @db.Uuid
  sessionId    String?  @map("session_id") @db.Uuid
  action       String
  deviceId     String?  @map("device_id")
  ip           String?
  userAgent    String?  @map("user_agent")
  geoCity      String?  @map("geo_city")
  geoCountry   String?  @map("geo_country")
  details      Json     @default("{}")
  signature    String
  createdAt    DateTime @default(now()) @map("created_at")

  @@index([userId, createdAt(sort: Desc)])
  @@index([action, createdAt(sort: Desc)])
  @@map("security_events")
}

model OidcPayload {
  id         String    @map("id")
  modelName  String    @map("model_name")
  payload    Json
  grantId    String?   @map("grant_id")
  userCode   String?   @map("user_code")
  uid        String?   @map("uid")
  expiresAt  DateTime? @map("expires_at")
  consumedAt DateTime? @map("consumed_at")

  @@id([id, modelName])
  @@index([modelName])
  @@index([grantId])
  @@index([uid])
  @@index([expiresAt])
  @@map("oidc_payloads")
}

model OidcSigningKey {
  id         String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  kid        String    @unique
  alg        String    @default("RS256")
  publicJwk  Json      @map("public_jwk")
  privateJwk Json      @map("private_jwk")
  encrypted  Boolean   @default(false)
  active     Boolean   @default(true)
  createdAt  DateTime  @default(now()) @map("created_at")
  rotatedAt  DateTime? @map("rotated_at")

  @@index([active])
  @@map("oidc_signing_keys")
}
model PasskeyCredential {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String    @map("user_id") @db.Uuid
  credentialId String    @unique @map("credential_id")
  publicKey    Bytes     @map("public_key")
  counter      BigInt    @default(0)
  transports   String[]  @default([])
  name         String?
  aaguid       String?
  createdAt    DateTime  @default(now()) @map("created_at")
  lastUsedAt   DateTime? @map("last_used_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("passkey_credentials")
}

model RecoveryCode {
  id        String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String    @map("user_id") @db.Uuid
  codeHash  String    @map("code_hash")
  usedAt    DateTime? @map("used_at")
  usedFromIp String?  @map("used_from_ip")
  createdAt DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, usedAt])
  @@map("recovery_codes")
}

model SecurityQuestion {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String   @map("user_id") @db.Uuid
  questionKey  String   @map("question_key")
  questionText String?  @map("question_text")
  answerHash   String   @map("answer_hash")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, questionKey])
  @@index([userId])
  @@map("security_questions")
}
```

## FILE: telink_api/prisma/migrations/20261004215950_profile_extend/migration.sql  (411 bytes)
```sql
-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "banner_url" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "categories" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "photo_url" TEXT,
ADD COLUMN     "work_company" TEXT,
ADD COLUMN     "work_title" TEXT;

```

## FILE: telink_api/prisma/migrations/20261008172840_stepup_security_questions/migration.sql  (811 bytes)
```sql
-- CreateTable
CREATE TABLE "security_questions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "question_key" TEXT NOT NULL,
    "question_text" TEXT,
    "answer_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "security_questions_user_id_idx" ON "security_questions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "security_questions_user_id_question_key_key" ON "security_questions"("user_id", "question_key");

-- AddForeignKey
ALTER TABLE "security_questions" ADD CONSTRAINT "security_questions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

```

## FILE: telink_api/libs/modules/users/src/users.controller.ts  (751 bytes)
```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.users.getMe(user.sub);
  }

  @Patch('me')
  @HttpCode(200)
  updateMe(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    return this.users.updateMe(user.sub, dto);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.users.getPublic(id);
  }
}
```

## FILE: telink_api/libs/modules/users/src/users.service.ts  (1619 bytes)
```ts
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
      if (v !== undefined) data[k] = v;
    }

    const profile = await this.prisma.profile.update({
      where: { userId },
      data,
    });
    return { profile };
  }

  async getPublic(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');
    return {
      user: this.publicUser(user),
      profile: user.profile,
    };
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
```

## FILE: telink_api/libs/modules/users/src/users.module.ts  (274 bytes)
```ts
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

## FILE: telink_api/libs/modules/users/src/index.ts  (64 bytes)
```ts
export * from './users.module';
export * from './users.service';
```

## FILE: telink_api/libs/modules/users/src/dto/index.ts  (37 bytes)
```ts
export * from './update-profile.dto';
```

## FILE: telink_api/libs/modules/users/src/dto/update-profile.dto.ts  (1032 bytes)
```ts
import {
  IsArray,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  IsUrl,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  firstName?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  headline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  workTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  workCompany?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  photoUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  bannerUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];
}
```

## FILE: telink_api/libs/modules/users/src/users.service.spec.ts  (2490 bytes)
```ts
import { Test } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '@telink/core';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn() },
      profile: { findUnique: jest.fn(), update: jest.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  describe('getMe', () => {
    it('returns user + profile', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        phone: '+216',
        email: 'a@b.com',
        emailVerified: true,
        status: 'active',
        createdAt: new Date(),
        profile: { firstName: 'A' },
      });
      const res: any = await service.getMe('u-1');
      expect(res.user.id).toBe('u-1');
      expect(res.profile?.firstName).toBe('A');
    });

    it('throws if user missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.getMe('nope')).rejects.toThrow(/not found/i);
    });
  });

  describe('updateMe', () => {
    it('updates provided fields only', async () => {
      prisma.profile.findUnique.mockResolvedValue({ userId: 'u-1' });
      prisma.profile.update.mockResolvedValue({
        userId: 'u-1',
        headline: 'New',
      });
      const res: any = await service.updateMe('u-1', { headline: 'New' });
      expect(res.profile?.headline).toBe('New');
      const arg = prisma.profile.update.mock.calls[0][0];
      expect(arg.data).toEqual({ headline: 'New' });
    });

    it('throws if profile missing', async () => {
      prisma.profile.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMe('nope', { headline: 'X' }),
      ).rejects.toThrow(/not found/i);
    });
  });

  describe('getPublic', () => {
    it('returns public view', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        phone: '+216',
        email: 'a@b.com',
        emailVerified: true,
        status: 'active',
        createdAt: new Date(),
        profile: { firstName: 'A', bio: 'hi' },
      });
      const res: any = await service.getPublic('u-1');
      expect(res.user.email).toBe('a@b.com');
      expect(res.profile?.bio).toBe('hi');
    });
  });
});
```

## FILE: telink_api/libs/core/src/security/jwt-auth.guard.ts  (3119 bytes)
```ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import type { JWK } from 'jose';
import { PrismaService } from '../database/prisma.service';
import { DpopService } from './dpop.service';
import { DPOP_EXEMPT_KEY } from './dpop.decorator';

export interface JwtPayload {
  sub: string;
  phone?: string;
  role?: string;
  sessionId?: string;
  scope?: 'access' | 'refresh' | 'signup';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly dpop: DpopService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();
    const auth = req.headers.authorization;

    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    const token = auth.slice('Bearer '.length).trim();
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
      if (payload.scope && payload.scope !== 'access') {
        throw new UnauthorizedException('Wrong token type');
      }
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    req.user = payload;

    // Routes marked @DpopExempt() skip DPoP entirely.
    const exempt = this.reflector.getAllAndOverride<boolean>(DPOP_EXEMPT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (exempt) return true;

    // Enforcement is off unless DPOP_ENFORCED=true in the environment.
    const enforced = process.env.DPOP_ENFORCED === 'true';
    const proof = (req.headers['dpop'] as string | undefined) ?? undefined;

    if (!proof) {
      if (!enforced) return true;
      throw new UnauthorizedException('DPoP proof required');
    }

    if (!payload.sessionId) {
      if (!enforced) return true;
      throw new UnauthorizedException('DPoP requires a session');
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
    });
    if (!session || session.revokedAt) {
      throw new UnauthorizedException('Session not found or revoked');
    }

    const expectedJwk = session.dpopPublicKeyJwk as JWK | null;
    if (!expectedJwk) {
      if (!enforced) return true;
      throw new UnauthorizedException('DPoP key not registered for this session');
    }

    const fullUrl = `${req.protocol}://${req.get('host') ?? 'localhost'}${req.originalUrl}`;
    try {
      await this.dpop.verify({
        proofJwt: proof,
        method: req.method,
        url: fullUrl,
        accessToken: token,
        expectedJwk,
      });
    } catch (e) {
      throw new UnauthorizedException(
        `DPoP verification failed: ${(e as Error).message}`,
      );
    }

    return true;
  }
}
```

## FILE: telink_api/libs/core/src/security/current-user.decorator.ts  (320 bytes)
```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from './jwt-auth.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtPayload => {
    const req = ctx.switchToHttp().getRequest();
    return req.user as JwtPayload;
  },
);
```

## FILE: telink_api/libs/core/src/security/roles.guard.ts  (1011 bytes)
```ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppRole, ROLES_KEY } from './roles.decorator';

interface RequestWithUser {
  user?: { sub: string; role?: AppRole; scope?: string };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AppRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const role = req.user?.role;
    if (!role) {
      throw new ForbiddenException('No role assigned');
    }
    if (role === 'super_admin') return true;
    if (!required.includes(role)) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
```

## FILE: telink_api/libs/core/src/security/roles.decorator.ts  (495 bytes)
```ts
/**
 * @Roles('admin', 'super_admin') - Restrict a route to specific roles.
 *
 * Requires the RolesGuard to be active. The guard reads req.user.role
 * (set by JwtAuthGuard from the JWT payload) and compares against the
 * allowed list.
 */
import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

export type AppRole =
  | 'user'
  | 'support'
  | 'moderator'
  | 'admin'
  | 'super_admin';

export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
```

## FILE: telink_api/libs/core/src/security/dpop.service.ts  (4172 bytes)
```ts
/**
 * DpopService - verifies DPoP proof JWTs (RFC 9449).
 *
 * A DPoP proof is a JWT signed with an ECDSA P-256 private key. Its header
 * carries the matching public JWK. The server verifies the signature, checks
 * that the request method and URL match, binds the proof to the bearer token
 * via an "ath" claim, and uses jti + Redis to prevent replay.
 *
 * We intentionally do NOT implement proof-of-possession for the entire OAuth
 * flow (that would require modifying oidc-provider). We only add a per-request
 * signature check on top of the existing bearer token auth. This gives the
 * same protection against token theft: a stolen bearer token cannot be used
 * without the matching DPoP private key.
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { decodeProtectedHeader, importJWK, jwtVerify, type JWK } from 'jose';
import { RedisService } from '../redis/redis.service';

export interface DpopVerifyInput {
  proofJwt: string;
  method: string;
  url: string;
  accessToken: string;
  expectedJwk: JWK;
}

export interface DpopVerifyResult {
  jti: string;
  jwk: JWK;
}

const MAX_AGE_SEC = 60;
const JTI_TTL_SEC = 120;

@Injectable()
export class DpopService {
  private readonly logger = new Logger(DpopService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async verify(input: DpopVerifyInput): Promise<DpopVerifyResult> {
    // 1. Header must declare typ=dpop+jwt, alg=ES256, and embed a public JWK.
    let header;
    try {
      header = decodeProtectedHeader(input.proofJwt);
    } catch {
      throw new Error('dpop_invalid_jwt_format');
    }
    if (header.typ !== 'dpop+jwt') throw new Error('dpop_invalid_typ');
    if (header.alg !== 'ES256') throw new Error('dpop_invalid_alg');
    if (!header.jwk) throw new Error('dpop_missing_jwk');

    const jwk = header.jwk as JWK;
    if (jwk.kty !== 'EC') throw new Error('dpop_invalid_kty');
    if ((jwk as { d?: string }).d) throw new Error('dpop_private_key_leaked');

    // 2. Verify the signature using the JWK embedded in the header.
    const publicKey = await importJWK(jwk, 'ES256');
    let payload: Record<string, unknown>;
    try {
      const { payload: p } = await jwtVerify(input.proofJwt, publicKey, {
        typ: 'dpop+jwt',
        maxTokenAge: MAX_AGE_SEC,
        clockTolerance: 5,
      });
      payload = p as Record<string, unknown>;
    } catch {
      throw new Error('dpop_invalid_signature');
    }

    // 3. Bind to HTTP method and path.
    if (payload.htm !== input.method) throw new Error('dpop_htm_mismatch');

    const expectedPath = this.pathOf(input.url);
    const proofPath = this.pathOf(String(payload.htu ?? ''));
    if (expectedPath !== proofPath) throw new Error('dpop_htu_mismatch');

    // 4. Bind to the specific bearer token via ath = sha256(token) base64url.
    const expectedAth = createHash('sha256')
      .update(input.accessToken)
      .digest('base64url');
    if (payload.ath !== expectedAth) throw new Error('dpop_ath_mismatch');

    // 5. jti replay protection via Redis SET NX.
    const jti = String(payload.jti ?? '');
    if (!jti) throw new Error('dpop_missing_jti');
    const key = `dpop:jti:${jti}`;
    const ok = await this.redis.client.set(key, '1', 'EX', JTI_TTL_SEC, 'NX');
    if (ok !== 'OK') throw new Error('dpop_jti_replayed');

    // 6. The embedded JWK must match the session's registered key.
    if (!this.jwkMatches(jwk, input.expectedJwk)) {
      throw new Error('dpop_jwk_mismatch');
    }

    return { jti, jwk };
  }

  private pathOf(raw: string): string {
    if (!raw) return '';
    try {
      const u = new URL(raw, 'http://x');
      return u.pathname;
    } catch {
      return raw;
    }
  }

  private jwkMatches(a: JWK, b: JWK): boolean {
    const ac = a as { kty?: string; crv?: string; x?: string; y?: string };
    const bc = b as { kty?: string; crv?: string; x?: string; y?: string };
    return (
      ac.kty === bc.kty &&
      ac.crv === bc.crv &&
      ac.x === bc.x &&
      ac.y === bc.y
    );
  }
}
```

## FILE: telink_api/libs/core/src/security/dpop.decorator.ts  (352 bytes)
```ts
import { SetMetadata } from '@nestjs/common';

/**
 * @DpopExempt() - mark a route as exempt from DPoP enforcement.
 *
 * Used on routes that must work before the client has registered its
 * DPoP key, e.g. /auth/dpop/register itself.
 */
export const DPOP_EXEMPT_KEY = 'dpop_exempt';
export const DpopExempt = () => SetMetadata(DPOP_EXEMPT_KEY, true);
```

## FILE: telink_api/libs/core/src/security/crypto.service.ts  (2221 bytes)
```ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * CryptoService - AES-256-GCM encryption for data at rest.
 *
 * Master key is read from SIGNING_KEY_MASTER (32 bytes, base64).
 * Format: base64( iv(12) || ciphertext || tag(16) )
 *
 * Used by SigningKeyService to encrypt private JWKs before storing
 * them in Postgres. Never used for user data - only for our own keys.
 */
@Injectable()
export class CryptoService {
  private readonly logger = new Logger(CryptoService.name);
  private readonly masterKey: Buffer;

  constructor(private readonly config: ConfigService) {
    const b64 = this.config.get<string>('SIGNING_KEY_MASTER');
    if (!b64) {
      throw new Error(
        'SIGNING_KEY_MASTER is not set. Generate with: openssl rand -base64 32',
      );
    }
    const key = Buffer.from(b64, 'base64');
    if (key.length !== 32) {
      throw new Error(
        'SIGNING_KEY_MASTER must decode to 32 bytes (256 bits)',
      );
    }
    this.masterKey = key;
  }

  /**
   * Encrypt a UTF-8 string. Output is base64 of iv || ciphertext || tag.
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.masterKey, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, encrypted, tag]).toString('base64');
  }

  /**
   * Decrypt a value produced by encrypt(). Throws if the key is wrong or
   * the ciphertext has been tampered with.
   */
  decrypt(payload: string): string {
    const raw = Buffer.from(payload, 'base64');
    if (raw.length < 12 + 16) {
      throw new Error('Encrypted payload too short');
    }
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const ciphertext = raw.subarray(12, raw.length - 16);
    const decipher = createDecipheriv('aes-256-gcm', this.masterKey, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString('utf8');
  }
}
```

## FILE: telink_api/libs/core/src/security/security-event-writer.service.ts  (2012 bytes)
```ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { PrismaService } from '../database/prisma.service';

export interface SecurityEventInput {
  userId: string | null;
  sessionId?: string | null;
  action: string;
  deviceId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  geoCity?: string | null;
  geoCountry?: string | null;
  details?: Record<string, unknown>;
}

@Injectable()
export class SecurityEventWriter {
  private readonly logger = new Logger(SecurityEventWriter.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get secret(): string {
    return (
      this.config.get<string>('JWT_SECRET') ??
      'dev-only-change-me-in-production'
    );
  }

  async write(input: SecurityEventInput): Promise<void> {
    const createdAt = new Date();
    const detailsJson = JSON.stringify(input.details ?? {});
    const signature = createHmac('sha256', this.secret)
      .update(
        [
          input.userId,
          input.sessionId,
          input.action,
          input.deviceId,
          input.ip,
          input.userAgent,
          detailsJson,
          createdAt.toISOString(),
        ]
          .map((p) => p ?? '')
          .join('|'),
      )
      .digest('hex');

    try {
      await this.prisma.securityEvent.create({
        data: {
          userId: input.userId,
          sessionId: input.sessionId ?? null,
          action: input.action,
          deviceId: input.deviceId ?? null,
          ip: input.ip ?? null,
          userAgent: input.userAgent ?? null,
          geoCity: input.geoCity ?? null,
          geoCountry: input.geoCountry ?? null,
          details: (input.details ?? {}) as object,
          signature,
          createdAt,
        },
      });
    } catch (e) {
      this.logger.error(`security event write failed: ${(e as Error).message}`);
    }
  }
}
```

## FILE: telink_api/libs/core/src/security/index.ts  (400 bytes)
```ts
export * from './token.service';
export * from './security-event-writer.service';
export * from './security-event.service';
export * from './security.module';
export * from './roles.decorator';
export * from './roles.guard';
export * from './jwt-auth.guard';
export * from './current-user.decorator';
export * from './crypto.service';
export * from './dpop.service';
export * from './dpop.decorator';
```

## FILE: telink_api/libs/core/src/security/security.module.ts  (1314 bytes)
```ts
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TokenService } from './token.service';
import { SecurityEventWriter } from './security-event-writer.service';
import { SecurityEventService } from './security-event.service';
import { AdminSecurityEventsController } from './admin-security-events.controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { CryptoService } from './crypto.service';
import { DpopService } from './dpop.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_SECRET') ?? 'dev-only-change-me-in-production',
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AdminSecurityEventsController],
  providers: [
    CryptoService,
    DpopService,
    TokenService,
    SecurityEventWriter,
    SecurityEventService,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    JwtModule,
    CryptoService,
    DpopService,
    TokenService,
    SecurityEventWriter,
    SecurityEventService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class SecurityModule {}
```

## FILE: telink_api/libs/modules/auth/src/auth.constants.ts  (1680 bytes)
```ts
export const ROLES = [
  'student',
  'employer',
  'organization',
  'entrepreneur',
  'company',
  'freelancer',
  'personal_use',
  'investor',
] as const;

export type Role = (typeof ROLES)[number];

export const SIGNUP_CODE_TTL_MS = 10 * 60 * 1000;
export const SIGNUP_TOKEN_TTL_S = 10 * 60;
export const SIGNUP_MAX_ATTEMPTS = 5;
export const SIGNUP_RATE_LIMIT_PER_EMAIL = 3;
export const SIGNUP_RATE_WINDOW_MS = 15 * 60 * 1000;

/** Impossible-travel detection. */
export const IMPOSSIBLE_TRAVEL_KMH = 900;
export const IMPOSSIBLE_TRAVEL_MIN_KM = 500;

/** Account lockout after repeated failed logins. */
export const LOCKOUT_MAX_ATTEMPTS = 5;
export const LOCKOUT_WINDOW_SEC = 15 * 60;
export const LOCKOUT_DURATION_SEC = Number(
  process.env.LOCKOUT_DURATION_SEC ?? 15 * 60,
);
/** Passkey (WebAuthn) ceremony constants. */
export const PASSKEY_CHALLENGE_TTL_SEC = 5 * 60;
/** Account recovery codes. */
export const RECOVERY_CODE_COUNT = 10;
export const RECOVERY_CODE_LENGTH = 12;
export const RECOVERY_RESET_TOKEN_TTL_S = 10 * 60;
export const RECOVERY_ATTEMPT_WINDOW_SEC = 60 * 60;
export const RECOVERY_MAX_ATTEMPTS = 5;
/** Crockford-style alphabet. No 0/O/1/I/L to avoid transcription errors. */
export const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Step-up verification. */
export const STEPUP_ELEVATED_TTL_SEC = 30 * 60;     // 15 minutes
export const STEPUP_QUESTION_COUNT = 3;             // must enroll exactly this many
export const STEPUP_REQUIRED_ANSWERS = 2;           // must answer this many to pass
export const STEPUP_ANSWER_MIN_LENGTH = 2;
export const STEPUP_ANSWER_MAX_LENGTH = 200;
export const STEPUP_MAX_ATTEMPTS_PER_HOUR = 5;
```

## FILE: telink_api/libs/modules/auth/src/stepup.guard.ts  (2529 bytes)
```ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '@telink/core';
import type { JwtPayload } from '@telink/core';
import { StepUpService } from './stepup.service';
import { STEPUP_QUESTION_COUNT } from './auth.constants';

export const STEPUP_REQUIRED_KEY = 'stepup_required';
export const RequireStepUp = () => SetMetadata(STEPUP_REQUIRED_KEY, true);

export const STEPUP_EXEMPT_KEY = 'stepup_exempt';
export const StepUpExempt = () => SetMetadata(STEPUP_EXEMPT_KEY, true);

/**
 * Marks a route as requiring step-up only when the user has already
 * enrolled security questions. Used on the enroll endpoint so
 * first-time enrollment is always allowed, but changing existing
 * questions requires verification.
 */
export const STEPUP_IF_ENROLLED_KEY = 'stepup_if_enrolled';
export const RequireStepUpIfEnrolled = () =>
  SetMetadata(STEPUP_IF_ENROLLED_KEY, true);

@Injectable()
export class StepUpGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly stepup: StepUpService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const exempt = this.reflector.getAllAndOverride<boolean>(
      STEPUP_EXEMPT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (exempt) return true;

    const required = this.reflector.getAllAndOverride<boolean>(
      STEPUP_REQUIRED_KEY,
      [context.getHandler(), context.getClass()],
    );
    const ifEnrolled = this.reflector.getAllAndOverride<boolean>(
      STEPUP_IF_ENROLLED_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required && !ifEnrolled) return true;

    // Enforcement off -> allow (dev / test).
    if (process.env.STEPUP_ENFORCED !== 'true') return true;

    const req = context.switchToHttp().getRequest<{ user?: JwtPayload }>();

    if (ifEnrolled) {
      const count = await this.prisma.securityQuestion.count({
        where: { userId: req.user?.sub ?? '' },
      });
      // No questions yet -> first-time enrollment, always allowed.
      if (count < STEPUP_QUESTION_COUNT) return true;
    }

    const elevated = await this.stepup.isElevated(req.user?.sessionId);
    if (!elevated) {
      throw new ForbiddenException(
        'Step-up verification required. Verify with biometric + security questions.',
      );
    }
    return true;
  }
}
```

## FILE: telink_api/libs/modules/auth/src/stepup.service.ts  (8947 bytes)
```ts
import { Injectable, Logger } from '@nestjs/common';
import { BizErr, PrismaService, RedisService, SecurityEventWriter } from '@telink/core';
import { hash as argonHash, verify as argonVerify } from '@node-rs/argon2';
import {
  STEPUP_ANSWER_MAX_LENGTH,
  STEPUP_ANSWER_MIN_LENGTH,
  STEPUP_ELEVATED_TTL_SEC,
  STEPUP_MAX_ATTEMPTS_PER_HOUR,
  STEPUP_QUESTION_COUNT,
  STEPUP_REQUIRED_ANSWERS,
} from './auth.constants';

export interface QuestionInput {
  questionKey: string;
  questionText?: string;
  /** Empty string means "keep existing hash for this questionKey". */
  answer?: string;
}

@Injectable()
export class StepUpService {
  private readonly logger = new Logger(StepUpService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly events: SecurityEventWriter,
  ) {}

  // â”€â”€ Enrollment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async enroll(userId: string, questions: QuestionInput[]) {
    if (!Array.isArray(questions) || questions.length !== STEPUP_QUESTION_COUNT) {
      throw BizErr.BadRequest(
        `Exactly ${STEPUP_QUESTION_COUNT} questions are required`,
      );
    }

    const existing = await this.prisma.securityQuestion.findMany({
      where: { userId },
    });
    const existingByKey = new Map(existing.map((e) => [e.questionKey, e]));

    // Validate each slot.
    const keys = new Set<string>();
    for (const q of questions) {
      if (!q.questionKey || typeof q.questionKey !== 'string') {
        throw BizErr.BadRequest('questionKey required for every question');
      }
      if (keys.has(q.questionKey)) {
        throw BizErr.BadRequest('Duplicate question keys are not allowed');
      }
      keys.add(q.questionKey);

      const answer = this.normalizeAnswer(q.answer ?? '');
      if (answer.length > 0) {
        // New answer provided - validate length.
        if (
          answer.length < STEPUP_ANSWER_MIN_LENGTH ||
          answer.length > STEPUP_ANSWER_MAX_LENGTH
        ) {
          throw BizErr.BadRequest(
            `Answer must be between ${STEPUP_ANSWER_MIN_LENGTH} and ${STEPUP_ANSWER_MAX_LENGTH} characters`,
          );
        }
      } else if (!existingByKey.has(q.questionKey)) {
        // Empty answer for a question that is NOT already in the DB.
        // We have no old hash to keep, so this is invalid.
        throw BizErr.BadRequest(
          `An answer is required for question: ${q.questionKey}`,
        );
      }
    }

    // Wipe old, recreate from scratch.
    await this.prisma.securityQuestion.deleteMany({ where: { userId } });

    let updated = 0;
    let kept = 0;
    for (const q of questions) {
      const answer = this.normalizeAnswer(q.answer ?? '');
      let answerHash: string;
      if (answer.length > 0) {
        answerHash = await argonHash(answer);
        updated++;
      } else {
        // Keep existing hash for this key.
        answerHash = existingByKey.get(q.questionKey)!.answerHash;
        kept++;
      }
      await this.prisma.securityQuestion.create({
        data: {
          userId,
          questionKey: q.questionKey,
          questionText: q.questionText ?? null,
          answerHash,
        },
      });
    }

    await this.events.write({
      userId,
      action: 'auth.stepup.questions_enrolled',
      details: { count: questions.length, updated, kept },
    });

    return { ok: true, count: questions.length, updated, kept };
  }

  // â”€â”€ Read questions (no answers) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async getQuestions(userId: string) {
    const rows = await this.prisma.securityQuestion.findMany({
      where: { userId },
      select: { id: true, questionKey: true, questionText: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows;
  }

  async status(userId: string, sessionId: string | undefined) {
    const count = await this.prisma.securityQuestion.count({
      where: { userId },
    });
    let elevated = false;
    let expiresAt: string | null = null;
    if (sessionId) {
      const raw = await this.redis.client.get(`stepup:elevated:${sessionId}`);
      if (raw) {
        elevated = true;
        const ttl = await this.redis.client.ttl(`stepup:elevated:${sessionId}`);
        expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
      }
    }
    return {
      hasQuestions: count === STEPUP_QUESTION_COUNT,
      questionCount: count,
      elevated,
      elevatedExpiresAt: expiresAt,
      enforced: process.env.STEPUP_ENFORCED === 'true',
    };
  }

  // â”€â”€ Verify answers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async verify(
    userId: string,
    sessionId: string | undefined,
    answers: Array<{ questionId: string; answer: string }>,
    ctx: { ip?: string | null; userAgent?: string | null },
  ) {
    if (!sessionId) throw BizErr.BadRequest('No session');

    if (!Array.isArray(answers) || answers.length !== STEPUP_REQUIRED_ANSWERS) {
      throw BizErr.BadRequest(
        `Exactly ${STEPUP_REQUIRED_ANSWERS} answers required`,
      );
    }

    // Rate limit by user.
    const rlKey = `stepup:attempts:${userId}`;
    const attempts = await this.redis.client.incr(rlKey);
    if (attempts === 1) {
      await this.redis.client.expire(rlKey, 3600);
    }
    if (attempts > STEPUP_MAX_ATTEMPTS_PER_HOUR) {
      throw BizErr.TooManyRequests(
        'Too many verification attempts. Try again later.',
      );
    }

    const rows = await this.prisma.securityQuestion.findMany({
      where: { userId },
    });

    const byId = new Map(rows.map((r) => [r.id, r] as const));

    let passed = 0;
    for (const a of answers) {
      const row = byId.get(a.questionId);
      if (!row) continue;
      const ok = await argonVerify(
        row.answerHash,
        this.normalizeAnswer(a.answer),
      ).catch(() => false);
      if (ok) passed++;
    }

    if (passed < STEPUP_REQUIRED_ANSWERS) {
      await this.events.write({
        userId,
        sessionId,
        action: 'auth.stepup.failed',
        ip: ctx.ip ?? null,
        userAgent: ctx.userAgent ?? null,
        details: { passed, required: STEPUP_REQUIRED_ANSWERS },
      });
      throw BizErr.Unauthorized('One or more answers are incorrect');
    }

    // Success - issue elevated token bound to the session.
    const key = `stepup:elevated:${sessionId}`;
    await this.redis.client.set(
      key,
      JSON.stringify({
        userId,
        verifiedAt: new Date().toISOString(),
        factors: ['security_questions'],
      }),
      'EX',
      STEPUP_ELEVATED_TTL_SEC,
    );

    // Clear rate limit on success.
    await this.redis.client.del(rlKey);

    await this.events.write({
      userId,
      sessionId,
      action: 'auth.stepup.passed',
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
    });

    const expiresAt = new Date(Date.now() + STEPUP_ELEVATED_TTL_SEC * 1000);
    return { elevated: true, expiresAt: expiresAt.toISOString() };
  }

  /**
   * Called after biometric is verified client-side. Records that the
   * biometric factor was satisfied. Combine with security_questions to
   * elevate the session.
   */
  async recordBiometric(
    userId: string,
    sessionId: string | undefined,
    ctx: { ip?: string | null; userAgent?: string | null },
  ) {
    if (!sessionId) throw BizErr.BadRequest('No session');

    const key = `stepup:factors:${sessionId}`;
    const existingRaw = await this.redis.client.get(key);
    const existing: string[] = existingRaw ? JSON.parse(existingRaw).factors : [];
    const factors = Array.from(new Set([...existing, 'biometric']));
    await this.redis.client.set(
      key,
      JSON.stringify({ factors }),
      'EX',
      STEPUP_ELEVATED_TTL_SEC,
    );

    await this.events.write({
      userId,
      sessionId,
      action: 'auth.stepup.biometric_recorded',
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
    });

    return { factors };
  }

  /**
   * Called by the StepUpGuard. Returns true if the session is elevated.
   */
  async isElevated(sessionId: string | undefined): Promise<boolean> {
    if (!sessionId) return false;
    const raw = await this.redis.client.get(`stepup:elevated:${sessionId}`);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw) as { userId: string };
      return !!data.userId;
    } catch {
      return false;
    }
  }

  async clearElevated(sessionId: string): Promise<void> {
    await this.redis.client.del(`stepup:elevated:${sessionId}`);
    await this.redis.client.del(`stepup:factors:${sessionId}`);
  }

  private normalizeAnswer(s: string): string {
    return s.trim().toLowerCase().replace(/\s+/g, ' ');
  }
}
```

## FILE: telink_api/libs/modules/auth/src/stepup.controller.ts  (2231 bytes)
```ts
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Ip,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { StepUpService } from './stepup.service';
import {
  RequireStepUpIfEnrolled,
  StepUpGuard,
} from './stepup.guard';

@Controller('auth/stepup')
@UseGuards(JwtAuthGuard)
export class StepUpController {
  constructor(private readonly stepup: StepUpService) {}

  /**
   * Enroll or replace security questions.
   *
   * First-time enrollment is always allowed. Changing existing questions
   * requires step-up verification first (protected by StepUpGuard when
   * the user already has 3 questions).
   */
  @Post('questions/enroll')
  @UseGuards(StepUpGuard)
  @RequireStepUpIfEnrolled()
  @HttpCode(200)
  async enroll(
    @CurrentUser() user: JwtPayload,
    @Body()
    body: {
      questions: Array<{
        questionKey: string;
        questionText?: string;
        answer: string;
      }>;
    },
  ) {
    return this.stepup.enroll(user.sub, body?.questions ?? []);
  }

  @Get('questions')
  async questions(@CurrentUser() user: JwtPayload) {
    return this.stepup.getQuestions(user.sub);
  }

  @Get('status')
  async status(@CurrentUser() user: JwtPayload) {
    return this.stepup.status(user.sub, user.sessionId);
  }

  @Post('verify')
  @HttpCode(200)
  async verify(
    @CurrentUser() user: JwtPayload,
    @Body()
    body: {
      answers: Array<{ questionId: string; answer: string }>;
    },
    @Headers('user-agent') userAgent?: string,
    @Ip() ip?: string,
  ) {
    return this.stepup.verify(user.sub, user.sessionId, body?.answers ?? [], {
      ip: ip ?? null,
      userAgent: userAgent ?? null,
    });
  }

  @Post('biometric')
  @HttpCode(200)
  async biometric(
    @CurrentUser() user: JwtPayload,
    @Headers('user-agent') userAgent?: string,
    @Ip() ip?: string,
  ) {
    return this.stepup.recordBiometric(user.sub, user.sessionId, {
      ip: ip ?? null,
      userAgent: userAgent ?? null,
    });
  }

  @Post('clear')
  @HttpCode(200)
  async clear(@CurrentUser() user: JwtPayload) {
    if (user.sessionId) await this.stepup.clearElevated(user.sessionId);
    return { ok: true };
  }
}
```

## FILE: telink_api/libs/modules/auth/src/dto/signup-complete.dto.ts  (659 bytes)
```ts
import {
  IsIn,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ROLES } from '../auth.constants';

export class SignupCompleteDto {
  @IsString()
  signupToken!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/, {
    message: 'Password must be at least 8 characters and contain a letter and a number',
  })
  password!: string;

  @IsString()
  @Length(1, 80)
  firstName!: string;

  @IsString()
  @Length(1, 80)
  lastName!: string;

  @IsString()
  @IsIn(ROLES as unknown as string[])
  role!: string;

  @IsString()
  @Length(1, 100)
  jobTitle!: string;
}
```

## FILE: telink_api/libs/modules/auth/src/dto/login.dto.ts  (241 bytes)
```ts
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  // Phone (E.164) or email â€” service detects which.
  @IsString()
  @MinLength(3)
  identifier!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}
```

## FILE: telink_api/apps/api/src/app.module.ts  (1140 bytes)
```ts
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import {
  AllExceptionsFilter,
  CoreConfigModule,
  PrismaModule,
  RedisModule,
  EmailModule,
  SecurityModule,
  GeoModule,
} from '@telink/core';
import { AuthModule } from '@telink/modules/auth';
import { UsersModule } from '@telink/modules/users';
import { OidcModule } from '@telink/modules/oidc';

import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true }),

    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => [
        { name: 'short', ttl: 1000, limit: 10 },
        { name: 'medium', ttl: 60_000, limit: 60 },
      ],
    }),

    CoreConfigModule,
    PrismaModule,
    RedisModule,
    EmailModule,
    SecurityModule,
    GeoModule,

    AuthModule,
    UsersModule,
    OidcModule,

    HealthModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
```

## FILE: telink_api/apps/api/src/main.ts  (936 bytes)
```ts
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  app.use(helmet());
  app.enableCors({
    origin: process.env.APP_CORS_ORIGINS?.split(',') ?? true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();

  const port = parseInt(process.env.APP_PORT ?? '3000', 10);
  await app.listen(port, '0.0.0.0');
  logger.log(`ðŸš€ API listening on http://0.0.0.0:${port}`);
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('Bootstrap failed:', e);
  process.exit(1);
});
```

## FILE: telink_api/package.json  (4533 bytes)
```json
{
    "name":  "telink-api",
    "version":  "0.1.0",
    "private":  true,
    "description":  "Telink backend - NestJS modular monolith",
    "license":  "UNLICENSED",
    "engines":  {
                    "node":  "\u003e=20.0.0",
                    "pnpm":  "\u003e=8.0.0"
                },
    "scripts":  {
                    "build":  "nest build",
                    "start":  "nest start",
                    "start:dev":  "nest start --watch",
                    "start:prod":  "node dist/apps/api/main",
                    "prisma:generate":  "prisma generate",
                    "prisma:migrate":  "prisma migrate dev",
                    "prisma:deploy":  "prisma migrate deploy",
                    "prisma:studio":  "prisma studio",
                    "test":  "jest",
                    "test:e2e":  "jest --config ./test/jest-e2e.json --runInBand",
                    "docker:up":  "docker compose up -d",
                    "docker:down":  "docker compose down"
                },
    "dependencies":  {
                         "@nestjs/common":  "^10.4.0",
                         "@nestjs/config":  "^3.2.3",
                         "@nestjs/core":  "^10.4.0",
                         "@nestjs/jwt":  "^10.2.0",
                         "@nestjs/platform-express":  "^10.4.0",
                         "@nestjs/throttler":  "^5.1.2",
                         "@node-rs/argon2":  "^2.0.0",
                         "@prisma/client":  "^5.20.0",
                         "class-transformer":  "^0.5.1",
                         "class-validator":  "^0.14.1",
                         "helmet":  "^7.1.0",
                         "ioredis":  "^5.4.1",
                         "jose":  "^5.9.6",
                         "@replit/oidc-provider":  "^8.8.0",
                         "reflect-metadata":  "^0.2.2",
                         "rxjs":  "^7.8.1",
                         "supertest":  "^7.0.0",
                         "zod":  "^3.23.8",
                         "@simplewebauthn/server":  "^11.0.0",
                         "@simplewebauthn/types":  "^11.0.0",
                         "maxmind":  "^4.3.0"
                     },
    "devDependencies":  {
                            "@nestjs/cli":  "^10.4.0",
                            "@nestjs/schematics":  "^10.1.4",
                            "@nestjs/testing":  "^10.4.0",
                            "@types/express":  "^4.17.21",
                            "@types/jest":  "^29.5.12",
                            "@types/node":  "^20.14.0",
                            "@types/supertest":  "^6.0.2",
                            "@typescript-eslint/eslint-plugin":  "^7.18.0",
                            "@typescript-eslint/parser":  "^7.18.0",
                            "eslint":  "^8.57.0",
                            "eslint-config-prettier":  "^9.1.0",
                            "jest":  "^29.7.0",
                            "prettier":  "^3.3.3",
                            "prisma":  "^5.20.0",
                            "source-map-support":  "^0.5.21",
                            "ts-jest":  "^29.2.0",
                            "ts-loader":  "^9.5.1",
                            "ts-node":  "^10.9.2",
                            "tsconfig-paths":  "^4.2.0",
                            "typescript":  "^5.5.4"
                        },
    "jest":  {
                 "moduleFileExtensions":  [
                                              "js",
                                              "json",
                                              "ts"
                                          ],
                 "rootDir":  ".",
                 "testRegex":  ".*\\.spec\\.ts$",
                 "transform":  {
                                   "^.+\\.(t|j)s$":  "ts-jest"
                               },
                 "collectCoverageFrom":  [
                                             "apps/**/*.(t|j)s",
                                             "libs/**/*.(t|j)s"
                                         ],
                 "coverageDirectory":  "./coverage",
                 "testEnvironment":  "node",
                 "testTimeout":  15000,
                 "moduleNameMapper":  {
                                          "^@telink/core(|/.*)$":  "\u003crootDir\u003e/libs/core/src/$1",
                                          "^@telink/modules/([a-z-]+)(|/.*)$":  "\u003crootDir\u003e/libs/modules/$1/src/$2"
                                      }
             }
}

```

## FILE: telink_api/tsconfig.json  (880 bytes)
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "target": "ES2022",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": false,
    "skipLibCheck": true,
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true,
    "strictBindCallApply": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "useUnknownInCatchVariables": true,
    "paths": {
      "@telink/core": ["libs/core/src"],
      "@telink/core/*": ["libs/core/src/*"],
      "@telink/modules/*": ["libs/modules/*/src"]
    }
  },
  "include": ["apps/**/*", "libs/**/*"],
  "exclude": ["node_modules", "dist", "coverage"]
}
```

## FILE: telink_api/nest-cli.json  (517 bytes)
```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "apps/api/src",
  "compilerOptions": {
    "deleteOutDir": true,
    "webpack": false,
    "tsConfigPath": "apps/api/tsconfig.app.json"
  },
  "monorepo": true,
  "projects": {
    "api": {
      "type": "application",
      "root": "apps/api",
      "entryFile": "main",
      "sourceRoot": "apps/api/src",
      "compilerOptions": {
        "tsConfigPath": "apps/api/tsconfig.app.json"
      }
    }
  }
}
```

## FILE: telink_api/test/setup-env.ts  (942 bytes)
```ts
/**
 * E2E test environment defaults.
 *
 * Runs before any test file loads, before NestJS ConfigModule reads .env.
 * dotenv does not override existing process.env keys, so anything set here
 * wins over .env values.
 *
 * Why: tests create their own tokens in beforeAll and reuse them across
 * a suite that may run for several minutes. Production token lifetimes are
 * short (15 min). A 60s test lifetime is too short. We force 1h here.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.LOG_LEVEL = 'warn';

// DPoP enforcement off during tests. Tests that want to exercise the
// enforcement path flip it in-memory per test (see test/dpop.e2e-spec.ts).
process.env.DPOP_ENFORCED = 'false';

// Step-up enforcement off during tests by default. Tests that want to
// exercise the enforcement path flip it in-memory per test.
process.env.STEPUP_ENFORCED = 'false';

```

## FILE: telink_api/test/jest-e2e.json  (414 bytes)
```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": "..",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" },
  "testTimeout": 180000,
  "setupFiles": ["<rootDir>/test/setup-env.ts"],
  "moduleNameMapper": {
    "^@telink/core(|/.*)$": "<rootDir>/libs/core/src/$1",
    "^@telink/modules/([a-z-]+)(|/.*)$": "<rootDir>/libs/modules/$1/src/$2"
  }
}
```

## FILE: telink_api/test/users.e2e-spec.ts  (3733 bytes)
```ts
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';
import { createHmac } from 'crypto';

jest.setTimeout(180000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21691' + rand();
const EMAIL = `p-${rand()}@example.com`;
const PASSWORD = 'Password1';

describe('Users (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);

    // Signup directly via API
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .send({ phone: PHONE, email: EMAIL })
      .expect(201);
    const signupId = start.body.signupId;

    // Force a known code by hashing ourselves
    const code = '999888';
    const secret = process.env.JWT_SECRET ?? 'dev-only-change-me-in-production';
    const codeHash = createHmac('sha256', secret)
      .update(`${EMAIL.toLowerCase()}:${code}`)
      .digest('hex');
    await prisma.pendingSignup.update({
      where: { id: signupId },
      data: { codeHash, attempts: 0, verifiedAt: null },
    });

    const verify = await request(app.getHttpServer())
      .post('/auth/signup/verify-email')
      .send({ signupId, code })
      .expect(201);

    const done = await request(app.getHttpServer())
      .post('/auth/signup/complete')
      .send({
        signupToken: verify.body.signupToken,
        password: PASSWORD,
        firstName: 'Pat',
        lastName: 'Tester',
        role: 'student',
        jobTitle: 'Dev',
      })
      .expect(201);

    accessToken = done.body.accessToken;
    userId = done.body.user.id;
  });

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({ where: { OR: [{ phone: PHONE }, { email: EMAIL }] } });
      if (u) {
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({ where: { OR: [{ phone: PHONE }, { email: EMAIL }] } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('GET /users/me without token â†’ 401', () =>
    request(app.getHttpServer()).get('/users/me').expect(401));

  it('GET /users/me â†’ 200 with profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.profile.firstName).toBe('Pat');
  });

  it('PATCH /users/me â†’ 200 with updated fields', async () => {
    const res = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ headline: 'Engineer', city: 'Tunis' })
      .expect(200);
    expect(res.body.profile.headline).toBe('Engineer');
    expect(res.body.profile.city).toBe('Tunis');
  });

  it('GET /users/:id â†’ 200 public profile', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${userId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.profile.headline).toBe('Engineer');
  });
});
```

## FILE: telink_api/test/stepup.e2e-spec.ts  (7581 bytes)
```ts
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(180000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21699' + rand();
const EMAIL = `stepup-${rand()}@example.com`;
const PASSWORD = 'Password1';

async function signup(app: INestApplication, prisma: PrismaService) {
  const start = await request(app.getHttpServer())
    .post('/auth/signup/start')
    .send({ phone: PHONE, email: EMAIL })
    .expect(201);
  const code = '778899';
  const secret = process.env.JWT_SECRET ?? 'dev-only-change-me-in-production';
  const codeHash = createHmac('sha256', secret)
    .update(`${EMAIL.toLowerCase()}:${code}`)
    .digest('hex');
  await prisma.pendingSignup.update({
    where: { id: start.body.signupId },
    data: { codeHash, attempts: 0, verifiedAt: null },
  });
  const verify = await request(app.getHttpServer())
    .post('/auth/signup/verify-email')
    .send({ signupId: start.body.signupId, code })
    .expect(201);
  const done = await request(app.getHttpServer())
    .post('/auth/signup/complete')
    .send({
      signupToken: verify.body.signupToken,
      password: PASSWORD,
      firstName: 'Step',
      lastName: 'Tester',
      role: 'student',
      jobTitle: 'Tester',
    })
    .expect(201);
  return {
    accessToken: done.body.accessToken,
    userId: done.body.user.id,
    sessionId: done.body.sessionId,
  };
}

describe('Step-up (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let userId: string;
  let questionIds: string[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DPOP_ENFORCED = 'false';
    process.env.STEPUP_ENFORCED = 'false'; // relaxed for these tests
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    const r = await signup(app, prisma);
    accessToken = r.accessToken;
    userId = r.userId;
  });

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({
        where: { OR: [{ phone: PHONE }, { email: EMAIL }] },
      });
      if (u) {
        await prisma.securityQuestion.deleteMany({ where: { userId: u.id } });
        await prisma.securityEvent.deleteMany({ where: { userId: u.id } });
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({
        where: { OR: [{ phone: PHONE }, { email: EMAIL }] },
      });
    } catch {
      /* ignore */
    }
    if (app) await app.close();
  });

  it('status -> not enrolled, not elevated', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/stepup/status')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.hasQuestions).toBe(false);
    expect(res.body.elevated).toBe(false);
  });

  it('enroll requires exactly 3 questions', async () => {
    await request(app.getHttpServer())
      .post('/auth/stepup/questions/enroll')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ questions: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/auth/stepup/questions/enroll')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        questions: [
          { questionKey: 'pet', answer: 'Rex' },
          { questionKey: 'city', answer: 'Tunis' },
        ],
      })
      .expect(400);
  });

  it('enroll -> 3 questions, hashed', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/stepup/questions/enroll')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        questions: [
          { questionKey: 'first_pet', questionText: 'First pet?', answer: 'Rex' },
          { questionKey: 'birth_city', questionText: 'City you were born?', answer: 'Tunis' },
          { questionKey: 'fav_teacher', questionText: 'Favorite teacher?', answer: 'Ms. Fatma' },
        ],
      })
      .expect(200);
    expect(res.body.count).toBe(3);

    const rows = await prisma.securityQuestion.findMany({ where: { userId } });
    expect(rows.length).toBe(3);
    for (const r of rows) {
      expect(r.answerHash).not.toBe('');
      expect(r.answerHash).not.toBe('Rex');
      expect(r.answerHash).not.toBe('Tunis');
    }
  });

  it('GET /questions -> 3 entries, no answers', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/stepup/questions')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(3);
    questionIds = res.body.map((q: { id: string }) => q.id);
    for (const q of res.body) {
      expect(q.answerHash).toBeUndefined();
      expect(q.questionKey).toBeDefined();
    }
  });

  it('verify with wrong answers -> 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/stepup/verify')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        answers: [
          { questionId: questionIds[0], answer: 'wrong' },
          { questionId: questionIds[1], answer: 'wrong' },
        ],
      })
      .expect(401);
  });

  it('verify with correct 2 of 3 -> elevated', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/stepup/verify')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        answers: [
          { questionId: questionIds[0], answer: 'Rex' },
          { questionId: questionIds[1], answer: 'Tunis' },
        ],
      })
      .expect(200);
    expect(res.body.elevated).toBe(true);
    expect(typeof res.body.expiresAt).toBe('string');
  });

  it('status after verify -> elevated=true', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/stepup/status')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.elevated).toBe(true);
    expect(res.body.hasQuestions).toBe(true);
  });

  it('answers are case-insensitive and whitespace-normalized', async () => {
    // clear elevated first
    await request(app.getHttpServer())
      .post('/auth/stepup/clear')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/stepup/verify')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        answers: [
          { questionId: questionIds[0], answer: '  REX  ' },
          { questionId: questionIds[1], answer: 'TUNIS' },
        ],
      })
      .expect(200);
  });

  it('clear -> elevated=false', async () => {
    await request(app.getHttpServer())
      .post('/auth/stepup/clear')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/auth/stepup/status')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.elevated).toBe(false);
  });
});
```

## FILE: docs/features/auth.md  (68423 bytes)
```md
# Auth (Signup + Login)

> Signup with phone + email + password. Login with email-or-phone + password.
> Custom JWT with rotating refresh tokens. Being reworked to OIDC + BFF (see section 11 Changelog).
**Owner:** `telink_api/libs/modules/auth`
**Depends on:** Prisma, Redis, EmailModule, OidcModule
**Depended on by:** every protected endpoint in the API

---

## 1. Overview

Users create an account with a phone number, an email, and a password. The email
is verified with a 6-digit code. After signup, users log in with either their
email or their phone, plus their password. Sessions are tracked server-side with
refresh tokens.

No social login. No passkeys yet (planned). No SMS. Email is the only
verification channel in v1.

## 2. Architecture

```
Mobile/Web client
|
| HTTPS POST /auth/signup/start (phone, email)
| HTTPS POST /auth/signup/verify-email (signupId, code)
| HTTPS POST /auth/signup/complete (signupToken, password, profile)
| HTTPS POST /auth/login (identifier, password)
| HTTPS GET /auth/me (Bearer token)
|
v
NestJS AuthModule
|
+-- AuthService (business logic)
+-- AuthController (HTTP routes)
+-- JwtAuthGuard (protects routes)
+-- CurrentUser (parameter decorator)
|
+-- Prisma -> auth.users, profiles, pending_signups, sessions
+-- Redis -> (future: rate limit, token families)
+-- Email -> verification codes (console in dev, SMTP in prod)
```

## 3. Data model

```prisma
model User {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  phone         String   @unique
  email         String   @unique
  emailVerified Boolean  @default(false) @map("email_verified")
  passwordHash  String   @map("password_hash")
  status        String   @default("active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  profile       Profile?
  sessions      Session[]
  @@map("users")
}

model PendingSignup {
  id         String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  phone      String
  email      String
  codeHash   String    @map("code_hash")
  attempts   Int       @default(0)
  expiresAt  DateTime  @map("expires_at")
  verifiedAt DateTime? @map("verified_at")
  createdAt  DateTime  @default(now()) @map("created_at")
  @@index([phone])
  @@index([email])
  @@index([expiresAt])
  @@map("pending_signups")
}

model Session {
  id               String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId           String    @map("user_id") @db.Uuid
  refreshTokenHash String    @map("refresh_token_hash")
  deviceId         String?   @map("device_id")
  ip               String?
  userAgent        String?   @map("user_agent")
  expiresAt        DateTime  @map("expires_at")
  revokedAt        DateTime? @map("revoked_at")
  createdAt        DateTime  @default(now()) @map("created_at")
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@index([refreshTokenHash])
  @@map("sessions")
}
```

## 4. API

**POST /auth/signup/start**

Request a verification code for a new signup.

Body: `{ "phone": "+21612345678", "email": "user@example.com" }`

Returns 201 `{ "signupId": "uuid" }`.

Errors: 409 if phone or email already registered. 429 if rate limited.

**POST /auth/signup/verify-email**

Verify the code sent to email.

Body: `{ "signupId": "uuid", "code": "123456" }`

Returns 201 `{ "signupToken": "jwt" }` - short-lived JWT (10 min) with scope=signup.

Errors: 401 invalid code. 400 expired or not verified.

**POST /auth/signup/complete**

Create the account.

Body:
```json
{
  "signupToken": "jwt",
  "password": "Password1",
  "firstName": "Seif",
  "lastName": "Doe",
  "role": "student",
  "jobTitle": "Engineer"
}
```

Returns 201 `{ accessToken, refreshToken, user, profile }`.

Errors: 401 bad signupToken. 409 account exists.

**POST /auth/login**

Log in with email or phone.

Body: `{ "identifier": "user@example.com", "password": "Password1" }`

Returns 200 `{ accessToken, refreshToken, user, profile }`.

Errors: 401 invalid credentials. 403 account not active.

**GET /auth/me**

Current user + profile.

Header: `Authorization: Bearer <accessToken>`

Returns 200 `{ user, profile }`.

Errors: 401 missing/invalid/expired token.

## 5. Security

- Password hashing: Argon2id via @node-rs/argon2 (default parameters, cost 12+)
- Access token: JWT, HS256, 15 min expiry
- Refresh token: JWT, HS256, 30 day expiry, stored as SHA-256 hash in DB
- Email code: 6 digits, HMAC-SHA256 hashed, 10 min TTL, max 5 attempts
- Signup token: short-lived (10 min) JWT with scope: "signup" - only accepted by /auth/signup/complete
- Rate limit: signup start is capped at 3 per email per 15 min
- Audit: (planned) every login, logout, failed attempt logged
- PII: emails are lowercased, phones are E.164-normalized

Known gaps (being fixed in Phase 1.5):

- No refresh token rotation
- No replay detection
- No device binding
- No account lockout on repeated failures
- No 2FA

## 6. Configuration

| Env var | Purpose | Default |
|---|---|---|
| JWT_SECRET | HMAC key for JWTs and OTP hashes | (required) |
| JWT_EXPIRES_IN | Access token lifetime | 15m |
| JWT_REFRESH_EXPIRES_IN | Refresh token lifetime | 30d |
| EMAIL_SENDER | DI token for the email provider | console in dev |

## 7. Testing

Unit tests: `libs/modules/auth/src/auth.service.spec.ts` - 10 tests

E2E tests: `test/auth.e2e-spec.ts` - 10 tests

```
pnpm test          # unit
pnpm test:e2e      # end-to-end (needs DB up)
```

## 8. How to modify

**Add a new field to signup**

1. Add to `PendingSignup` and `User`/`Profile` in `schema.prisma`
2. `pnpm prisma migrate dev --name add_<field>`
3. Add to the DTO in `dto/signup-complete.dto.ts`
4. Pass it through in `AuthService.signupComplete`
5. Update tests

**Change password rules**

1. Edit the regex in `dto/signup-complete.dto.ts`
2. Update the same rule on the mobile side in `signup_password_page.dart`
3. Update tests

**Add a new auth method (e.g. passkey)**

1. New table `Credential` in `schema.prisma`
2. New service `PasskeyService`
3. New controller `PasskeyController`
4. Wire into `AuthModule`
5. Update the mobile login screen

## 9. Related modules

OidcModule (libs/modules/oidc) - the OIDC provider. See section 10.

### 9.1 Token Rotation and Replay Detection (Phase 1.5c)

> Implemented 2026-10-05. RFC 9700 compliant.

#### What it does

Every refresh token is used exactly once. When a client calls
`POST /auth/refresh`, the server:

1. Atomically marks the presented token as used
2. If it succeeds, issues a new access token and a new refresh token
3. If the token was already used (a replay), revokes the entire session
   and returns 401

#### Why

RFC 9700 (OAuth 2.0 Security Best Current Practice) mandates refresh token
rotation with replay detection. Without it, a stolen refresh token gives
the attacker indefinite access. With it, the theft is detected the first
time either party tries to reuse the token.

#### The atomic compare-and-set

The critical bit is one SQL statement inside `TokenService.rotate`:

```sql
UPDATE refresh_tokens rt
SET used_at = now()
FROM sessions s
WHERE rt.session_id = s.id
  AND rt.token_hash = $1
  AND rt.used_at IS NULL
  AND rt.expires_at > now()
  AND s.revoked_at IS NULL
RETURNING rt.id, rt.session_id, s.user_id
```

If this returns 1 row, we won the race - proceed. If 0, the token was
already used -> replay. Doing this in a single atomic statement (instead
of a check-then-update) eliminates the concurrency race that lets two
requests both think they have a fresh token.

#### Storage

- Client stores the refresh token in `flutter_secure_storage`
- Server stores only the SHA-256 hash in `refresh_tokens.token_hash`
- Plaintext tokens are never logged or persisted

#### Detection -> response

When a replay is detected:

- The session is marked `revoked_at = now()`, `revoked_reason = 'replay_detected'`
- All unused tokens in that session are marked used
- A `security_events` row is written: `auth.token.replay_detected`
- The API returns 401 UNAUTHORIZED with message `Session revoked: refresh token replay detected`
- The API logger emits `ERROR REPLAY: session <uuid> revoked`

#### Tables

- `refresh_tokens` - one row per issued refresh token, linked to a session
- `sessions.revoked_at` / `sessions.revoked_reason` - set when a session is killed

#### Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | /auth/refresh | Rotate a refresh token |

Body: `{ "refreshToken": "..." }`

Success: 200 `{ accessToken, refreshToken, user, profile }`

Failure: 401 with code UNAUTHORIZED and message explaining the reason

#### How to modify

- Change refresh token TTL: edit `REFRESH_TTL_SECONDS` in `libs/core/src/security/token.service.ts`
- Change grace window (currently none - zero tolerance): modify the SQL in `rotate()` to allow the previous token within N seconds
- Add a security event action: call `this.audit()` in `token.service.ts` from a new location

### 9.2 Audit Log and Roles (Phase 1.5d1)

> Implemented 2026-10-05.

#### What it does

- Every sensitive auth event is stored in `security_events` with an HMAC-SHA256 signature
- An `/admin/security-events` endpoint lets staff read and filter the log
- A `verify` endpoint recomputes the HMAC to prove an event hasn't been tampered with
- Users have a `role` field: `user` (default), `support`, `moderator`, `admin`, `super_admin`
- `RolesGuard` restricts admin endpoints to the right roles

#### Roles

| Role | Purpose |
|---|---|
| `user` | Normal user (default) |
| `support` | Can read security events, help with tickets |
| `moderator` | Can read events, remove reported content (later) |
| `admin` | Full admin, except changing other admins' roles |
| `super_admin` | Everything, including promoting/demoting admins |

The guard treats `super_admin` as a wildcard - always allowed.

#### Event actions written so far

- `auth.token.rotated`
- `auth.token.replay_detected`
- `auth.token.invalid_presented`

Future actions (1.5d2+):

- `auth.login.succeeded`, `auth.login.failed`, `auth.login.new_device`
- `auth.login.impossible_travel`
- `auth.session.revoked`
- `user.profile.updated`, `user.email.changed`, `user.phone.changed`

#### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/admin/security-events` | support+ | List with filters |
| GET | `/admin/security-events/:id/verify` | admin+ | Verify HMAC signature |

Query params for list: `userId`, `action`, `from`, `to`, `limit` (max 200), `cursor`.

Response:
```json
{
  "items": [ { "id": "", "userId": "", "action": "", "ip": "", "userAgent": "", "details": {}, "signature": "", "createdAt": "" } ],
  "nextCursor": "opaque-id-or-null",
  "hasMore": true
}
```

#### Signature scheme

Each event's HMAC is computed over:

```
userId | sessionId | action | deviceId | ip | userAgent | details(JSON) | createdAt(ISO)
```

with `JWT_SECRET` as the key. `verifySignature()` recomputes and compares. Tampering with any field (except `id` and `signature`) invalidates the signature.

#### Where it lives

```
libs/core/src/security/
  roles.decorator.ts           - @Roles(...)
  roles.guard.ts               - enforces @Roles
  jwt-auth.guard.ts            - verifies Bearer JWT
  current-user.decorator.ts    - @CurrentUser()
  security-event.service.ts    - read + verify
  admin-security-events.controller.ts
```

#### How to promote a user to admin

```sql
UPDATE users SET role = 'super_admin' WHERE email = 'your-admin@example.com';
```

After promoting, the user must log in again (or refresh) to receive a new JWT containing the updated role.

#### How to add a new event action

In `token.service.ts`, call the private `audit()` method:

```ts
await this.audit({
  userId,
  sessionId,
  action: 'auth.login.new_device',
  deviceId, ip, userAgent,
  details: { previousDeviceCount: 3 },
});
```

It will compute the signature and write the row. Nothing else to do.

### 9.3 Session Management (Phase 1.5d2a)

> Implemented 2026-10-05.

#### What it does

Lets a user see and control all their active sessions. This is the backend
for the "Where you're logged in" screen in the mobile app (Phase 1.5d2c).

#### Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/auth/sessions` | List active sessions |
| DELETE | `/auth/sessions/:id` | Revoke one session (must be yours) |
| DELETE | `/auth/sessions` | Revoke all others except the current |

#### The `sessionId` JWT claim

Every access token now carries a `sessionId` claim. This lets the server
know which session is making a request, so we can:

- Mark the current session with `isCurrent: true` in the list
- Skip the current session when revoking all others

#### List response shape

```json
[
  {
    "id": "uuid",
    "deviceId": "string-or-null",
    "ip": "203.0.113.42",
    "userAgent": "Mozilla/5.0...",
    "geoCity": "Tunis",
    "geoCountry": "TN",
    "createdAt": "2026-10-05T19:37:29.892Z",
    "lastSeenAt": "2026-10-05T19:37:29.892Z",
    "isCurrent": true
  }
]
```

`deviceId` and geo fields are currently null for PowerShell test clients.
They populate once the mobile app sends them (Phase 1.5d3).

#### Revoke reasons recorded

- `user_requested` - user revoked a single session manually
- `user_requested_all_others` - user signed out other devices
- `replay_detected` - refresh token replay triggered auto-revoke
- `admin_revoked` - (future) admin forced logout

Each revocation writes a `security_events` row with action
`auth.session.revoked` and the reason in `details.reason`.

#### How to modify

- Change session TTL: edit `REFRESH_TTL_SECONDS` in `token.service.ts` - it determines session expiry too
- Add a revoke reason: call `TokenService.revokeForUser(userId, sessionId, 'your_reason')`
- Auto-revoke old sessions on new login: in `AuthService.login`, call `TokenService.revokeAllExcept` before issuing tokens

## 9.4 Login Alerts (Phase 1.5d2b)

> Implemented 2026-10-05.

### What it does

Every login is recorded. When a user logs in from a new User-Agent we've
never seen for them, we send an email alert with the time, device, IP,
and location.

### Events written on every login attempt

| Event | When |
|---|---|
| `auth.login.succeeded` | Password matched, account active |
| `auth.login.failed` | Password wrong, or account not active |
| `auth.login.new_device` | First time this UA logs in for this user |

### New-device detection (v1)

User-Agent string. If no prior `Session` for the user has the same
User-Agent, we consider it a new device. This is a proxy until we have
real device fingerprints (Phase 1.5d3).

### The alert email

Plain-text email sent via the existing `EmailSender`. Contains:

- Timestamp (UTC)
- User-Agent (device/browser)
- IP address
- Location (if known from geo)

Sent asynchronously so it never blocks the login response. Failures are
logged but do not fail the login.

### Response shape

`POST /auth/login` now returns an extra field:


{ "isNewDevice": true }

The mobile app can use this to show a one-time banner: "New sign-in from
this device" or to prompt for 2FA in future phases.

How to modify
Change alert threshold: edit the previousFromSameUa logic in AuthService.login

Change email copy: edit sendNewDeviceAlert in auth.service.ts

Disable alerts temporarily: comment out the if (isNewDevice) block

Add a second channel (SMS, push): send from within sendNewDeviceAlert


## 9.5 IP-Based Geolocation (Session 2)

> Implemented 2026-10-07.

### What it does

Every login resolves the client's real location from their IP address,
using a self-hosted MaxMind-format database. Client-supplied
x-geo-lat / x-geo-lng headers are now IGNORED.

### Why

Before this, impossible-travel detection relied on the client telling
the server where it was. A malicious client could lie. Now the server
looks up the location itself from the connection IP.

### Data source

DB-IP Lite (free, no account, monthly updates):
    https://db-ip.com/db/download/ip-to-city-lite

Downloaded once to:
    telink_api/data/dbip-city-lite.mmdb

Path configured via:
    GEOIP_DB_PATH=./data/dbip-city-lite.mmdb

The file is MaxMind DB format and works with the `maxmind` npm package
(v4.x, CommonJS).

### Component

    libs/core/src/geo/geo.service.ts

    lookup(ip: string | null): GeoLocation

    GeoLocation = { city, country, countryCode, lat, lng }
    Returns nulls for private/loopback IPs or missing database.

    Private IP detection:
        127.0.0.0/8, ::1, 10.0.0.0/8, 172.16.0.0/12,
        192.168.0.0/16, 169.254.0.0/16, fe80::/10, fc00::/7

### Login flow

    1. Request arrives -> @Ip() decorator gives the client IP
    2. In test mode, x-test-ip header overrides (never in production)
    3. GeoService.lookup(ip) returns { city, country, lat, lng }
    4. Session row gets geoCity, geoCountry, geoLat, geoLng, geoSource='ip'
    5. Impossible-travel detection uses these coordinates

### Limitations

    - VPN users appear at the VPN's exit location. Correct behavior.
    - Mobile carriers may route through a hub city, not the user's exact
      location. Better than nothing.
    - DB-IP Lite coverage is good but not exhaustive. Some IPs return
      nulls. In that case we simply skip impossible-travel for that login.
    - The mmdb file is ~90MB. Updated monthly. Should be refreshed by a
      cron job (Phase 16).

### How to modify

- Update the database: redownload dbip-city-lite.mmdb, restart the API.
  The GeoService reloads on boot.
- Change lookup source: swap the `maxmind` package for any MaxMind-DB
  reader. The interface is the same.
- Add country-only fallback: return country without city when the city
  is missing in the DB.
## 9.5 Device Identity (Phase 1.5d3)

> Implemented 2026-10-05.

### What it does

Clients send a stable identifier as the `x-device-id` header on login and
refresh. The server prefers it over User-Agent for new-device detection.
A generated device id is harder to spoof accidentally than a UA string,
because it is unique per app install, not per browser build.

### Client contract (mobile)

The mobile app generates a device id once on first launch and stores it
in flutter_secure_storage. Recommended formula:

  SHA-256( installID + "|" + os + "|" + model + "|" + "telink-v1" ).substring(0, 32)

Guidelines:

- Generate on first app launch
- Store in secure storage
- Never regenerate until the app is reinstalled
- Do NOT include advertising IDs, IMEI, MAC, or any hardware identifier
- Send as x-device-id header on POST /auth/login and POST /auth/refresh

### Server behavior

On login:

- If x-device-id is present: isNewDevice = (no prior session for this user has that deviceId)
- Else if User-Agent is present: isNewDevice = (no prior session for this user has that User-Agent)
- Else: isNewDevice = false

The normalized device id is stored on Session.deviceId and appears in
every security_events row written during that session.

### Validation

normalizeDeviceId in auth.service.ts:

- Trims whitespace
- Rejects empty strings
- Rejects values longer than 128 characters
- Rejects values containing control characters (\\x00-\\x1f, \\x7f)
- Returns null on any rejection (falls back to User-Agent path)

### Detection method recorded

Every auth.login.new_device event includes details.detectionMethod:

- "device_id" - new-device decision made using x-device-id
- "user_agent" - decision made using User-Agent (fallback)
- "none" - neither was present (very rare)

This lets you audit why a login was flagged as new.

### Limitations

- Not hardware-bound. A determined attacker can spoof it.
- Web clients may send a browser fingerprint, weaker than mobile.
- Phase 1.5e may add hardware attestation (Play Integrity, App Attest).

### How to modify

- Change validation: edit normalizeDeviceId in auth.service.ts
- Change client generation: mobile code in telink_app (later phase)
- Add hardware attestation: new column on Session plus verification in login
## 9.6 Impossible Travel Detection (Phase 1.5d4)

> Implemented 2026-10-06.

### What it does

Every login may include coordinates via x-geo-lat / x-geo-lng headers.
The server compares the new coordinates with the user's last known
location. If the implied travel speed exceeds 900 km/h (commercial jet),
the login is flagged and the user gets an alert email.

### How coordinates arrive

The client sends them as headers on POST /auth/login:

    x-geo-lat: 36.8065
    x-geo-lng: 10.1815
    x-geo-city: Tunis
    x-geo-country: TN

The mobile app will populate these from GPS in a later phase. For now,
tests and tools can send them manually.

### Algorithm

1. On login, look up the user's most recent non-revoked session that
   has non-null geoLat and geoLng.
2. Compute haversine distance between previous and current coordinates.
3. If distance < 500 km, skip (avoids noise from small GPS jitter).
4. Compute elapsed time = now - previous session's createdAt.
5. Compute implied speed = distance / elapsed_hours.
6. If speed > 900 km/h, flag.

### Constants

Defined in libs/modules/auth/src/auth.constants.ts:

    IMPOSSIBLE_TRAVEL_KMH = 900
    IMPOSSIBLE_TRAVEL_MIN_KM = 500

### What happens on flag

1. A security_events row is written: auth.login.impossible_travel
2. details contains: previousCity, previousCountry, previousAt,
   currentCity, currentCountry, distanceKm, elapsedSeconds, speedKmh
3. The API logs a WARN: IMPOSSIBLE TRAVEL for <user>: <A> -> <B> (...)
4. The user gets an email: "Unusual sign-in activity on your Telink account"
5. Login still succeeds. We do not block; we inform.

### Why not block

Meta, Google, and most banks alert rather than block on first detection.
Blocking causes false positives (VPNs, flights, mobile IP switching) and
locks out legitimate users. We escalate if the same user has repeated
events, but the immediate response is notification.

### Limitations

- Depends on client-supplied coordinates. A malicious client could lie.
  Real IP-based geocoding is a future phase.
- Requires the previous login to have coordinates. First login never
  triggers.
- Thresholds are global. Per-country tuning is possible but not needed yet.

### How to modify

- Change threshold: edit IMPOSSIBLE_TRAVEL_KMH in auth.constants.ts
- Change minimum distance: edit IMPOSSIBLE_TRAVEL_MIN_KM
- Add blocking: throw in detectImpossibleTravel before sending the alert
- Add IP-based geocoding: replace ctx.geoLat/ctx.geoLng with an IP lookup

## 9.7 Account Lockout (Phase 1.5d5)

> Implemented 2026-10-06.

### What it does

After 5 failed logins within a 15-minute window, the account is locked
for 15 minutes. During the lock, even correct passwords are rejected
with code ACCOUNT_LOCKED. A successful login resets the counters.

### Storage

Redis. Keys:

    lockout:failed:<identifier>   counter, TTL 15 min
    lockout:locked:<identifier>   flag, TTL 15 min

`<identifier>` is the trimmed login identifier (email or phone). Emails
are lowercased by the caller before reaching this service.

### Endpoint behavior

POST /auth/login:

- Locked account -> 429 with code ACCOUNT_LOCKED and details.retryAfterSec
- Wrong password on unlocked -> 401, counter incremented
- 5th wrong password -> 429 with code ACCOUNT_LOCKED
- Correct password on unlocked -> 200, counters cleared

### Config

auth.constants.ts:

    LOCKOUT_MAX_ATTEMPTS = 5
    LOCKOUT_WINDOW_SEC = 15 * 60
    LOCKOUT_DURATION_SEC -> read at call time from process.env,
                            falls back to 15 * 60

Reading LOCKOUT_DURATION_SEC at call time (not module load) lets tests
override it via env without restarting the process.

### Fails open on Redis errors

If Redis is unreachable:

- isLocked returns { locked: false }
- recordFailure returns { locked: false, attempts: 0 }
- recordSuccess is a no-op

This is deliberate. A Redis outage must never block legitimate logins.
We log a warning, temporarily lose lockout enforcement, and keep the
app running.

### Constants vs env vars

LOCKOUT_MAX_ATTEMPTS and LOCKOUT_WINDOW_SEC are true constants â€” read
at module load, no env override.

LOCKOUT_DURATION_SEC is environment-dependent â€” read at call time so
tests can shorten it.

### How to modify

- Change the threshold: edit LOCKOUT_MAX_ATTEMPTS in auth.constants.ts
- Change the lock duration: change LOCKOUT_DURATION_SEC fallback or set
  env var LOCKOUT_DURATION_SEC
- Add lockout to signup or other endpoints: inject LockoutService and
  call isLocked/recordFailure/recordSuccess around the action
- Add a security_events row on lock: currently we log a warning, we do
  not write an event. Add one if you want the audit trail to include it.


## 9.8 Mobile Hardening (Phase 1.5e)

> Implemented 2026-10-06.

### What it does

Client-side protections that require mobile code (some activate only on
Android or iOS builds). Together with the server-side phases 1.5a-1.5d5,
this brings us to MASVS L2 compliance.

### Features

1. Clipboard auto-clear (all platforms)
   - After copying a sensitive string, the clipboard is cleared after 60s.
   - Only clears if the user has not copied something else in the meantime.

2. In-memory wipe on long background (all platforms)
   - When the app is backgrounded for more than 60 seconds, we fire an
     in-app event to wipe in-memory state.
   - The tokens remain in secure storage; only in-RAM copies are discarded.

3. Secure storage audit (all platforms)
   - On boot, verifies flutter_secure_storage is functional by writing,
     reading, and deleting a probe key.
   - If the probe fails, we log a warning. Tokens will not be stored.

4. Certificate pinning (mobile only, config ready)
   - CertPinning.build() returns an interceptor when the app runs on
     Android or iOS in release mode with pins configured.
   - On web or in debug, it returns null. The browser handles TLS.
   - To add pins: see lib/core/security/cert_pinning.dart.

5. Jailbreak / root detection (mobile only)
   - Uses flutter_jailbreak_detection.
   - Returns a boolean. We do NOT block the app. The signal is available
     for sensitive screens to make their own decisions.

6. Screen capture prevention (Android only)
   - Uses flutter_windowmanager FLAG_SECURE.
   - Blocks screenshots and screen recording. iOS not implemented.

7. Anti-debug signal (mobile only)
   - Detects Dart VM service port in release builds.
   - Speed bump only. Full anti-debug requires native code.

### Where it lives

    telink_app/lib/core/security/
      clipboard_service.dart
      lifecycle_service.dart
      secure_storage_audit.dart
      cert_pinning.dart
      device_integrity.dart
      screen_security.dart
      anti_debug.dart

### Wired into

- lib/main.dart         -> SecureStorageAudit.isAvailable() on boot
- lib/app.dart          -> LifecycleService wraps the app
- lib/core/network/dio_client.dart -> CertPinning.build()

### How to modify

- Add certificate pins: edit the allowedSha256 list in cert_pinning.dart
- Change the background wipe threshold: edit _wipeAfter in lifecycle_service.dart
- Change the clipboard TTL: edit _clearAfter in clipboard_service.dart
- Enable screen capture prevention on a specific screen: call
  ScreenSecurity.enable() in initState and disable() in dispose

### Notes

- On Flutter Web, mobile-only packages are no-ops. The app still works.
- On Android release builds, all 7 features activate.
- On iOS release builds, 6 of 7 activate (screen capture is Android-only).

## 9.9 Passkeys (WebAuthn) - Backend (Phase 1.5f1)

> Implemented 2026-10-06. Backend only.

### What it does

Full WebAuthn/FIDO2 backend for passkey registration and login. Clients
(web or mobile) call these endpoints, and the server verifies the
cryptographic ceremony. Passwords remain available as a fallback.

### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /auth/passkey/register/begin | yes | Get challenge + options to create a passkey |
| POST | /auth/passkey/register/finish | yes | Verify attestation, save public key |
| POST | /auth/passkey/login/begin | no | Get challenge to sign in |
| POST | /auth/passkey/login/finish | no | Verify assertion, issue tokens |
| GET | /auth/passkey | yes | List my passkeys |
| DELETE | /auth/passkey/:id | yes | Remove one |

### Data model

model PasskeyCredential:

- id: uuid
- userId: uuid (FK to User)
- credentialId: unique string (base64url from authenticator)
- publicKey: Bytes (raw public key)
- counter: BigInt (WebAuthn signature counter)
- transports: String[] (usb, nfc, ble, internal, hybrid)
- name: string | null (user-supplied label, e.g. "My iPhone")
- aaguid: string | null (authenticator model identifier)
- createdAt: DateTime
- lastUsedAt: DateTime | null

### Challenge storage

Challenges are stored in Redis, not Postgres:

- passkey:register:<userId> -> challenge, TTL 5 min
- passkey:register:name:<userId> -> device name, TTL 5 min
- passkey:auth:<sessionId> -> challenge JSON, TTL 5 min

sessionId is a random 24-byte base64url string, returned to the client.
After a successful ceremony, the challenge is deleted (single-use).

### Configuration

| Env var | Purpose | Dev default |
|---|---|---|
| WEBAUTHN_RP_ID | Relying Party ID (must match origin hostname) | localhost |
| WEBAUTHN_RP_NAME | Display name shown in the biometric prompt | Telink |
| WEBAUTHN_ORIGIN | Allowed origin (must match browser URL) | http://localhost:8080 |

For localhost development, RP_ID must be exactly "localhost" (not 127.0.0.1)
and ORIGIN must be exactly "http://localhost:8080". Any mismatch and
WebAuthn fails with a security error.

### Security properties

- Private key never leaves the user's device.
- Public key stored on server; cannot be used to authenticate.
- Signature counter prevents cloned authenticator replay.
- Challenge is single-use and expires in 5 minutes.
- RP ID binding prevents phishing (the credential only works on telink's domain).
- User verification (biometric or PIN) required by the OS at signing time.

### Dependencies

- @simplewebauthn/server@11 - ceremony verification
- @simplewebauthn/types@11 - TypeScript type definitions

Note: in v11, types live in @simplewebauthn/types. In v13+, they moved
into the server package. If you upgrade to v13, change the imports.

### How to modify

- Change challenge TTL: edit PASSKEY_CHALLENGE_TTL_SEC in auth.constants.ts
- Change user verification policy: edit userVerification in beginRegistration
- Change attestation: edit attestationType (currently "none" for privacy)
- Add passkey-only accounts (no password): relax the /auth/login path

### WebAuthn viability check (Phase 1.5f2a)

A diagnostic page at /debug/webauthn confirms the browser exposes
WebAuthn. Result on SRWare Iron (Chromium fork), Windows 10:

    Secure context (HTTPS or localhost)     -> âœ…
    PublicKeyCredential API                 -> âœ…
    navigator.credentials API               -> âœ…
    Device has platform authenticator       -> âŒ

Verdict: the browser supports WebAuthn. The dev machine has no
platform authenticator configured (Windows Hello not set up, no
biometric hardware). This is expected on a development PC.

Passkey UI is deferred to the mobile build (Phase 1.5f2b) where the
native `passkeys` plugin provides cleaner integration and full
biometric support. The backend (1.5f1) remains complete and tested.


### Client UI (Phase 1.5f2b)

Web UI for passkey registration now works end-to-end.

Location:
    telink_app/lib/features/profile/presentation/pages/passkeys_page.dart

Flow:
    1. User opens Profile -> Security -> Passkeys
    2. Taps "Add passkey" FAB
    3. Names the passkey (e.g. "My laptop")
    4. Browser calls navigator.credentials.create()
    5. User confirms via biometric / PIN / security key
    6. Server verifies and stores public key

Delete flow:
    Tap the trash icon -> confirm dialog -> DELETE /auth/passkey/:id

User verification is optional on the server (requireUserVerification: false)
because the virtual authenticator used in dev does not support it. Real
devices still do biometric verification at the OS level.

### JS interop details

The WebAuthn client lives in:

    lib/core/security/webauthn_client_web.dart    (web)
    lib/core/security/webauthn_client_stub.dart   (non-web)

Conditional export picks the right one at compile time. On non-web it
throws UnsupportedError so mobile builds do not try to use it.

Registration uses:
    PublicKeyCredential.parseCreationOptionsFromJSON()
    navigator.credentials.create()
    credential.toJSON()

Available in SRWare Iron 133 and all modern Chromium browsers.

### Sign-in UI (Phase 1.5f2c)

Sign in with a passkey works end-to-end on the web build.

Location:
    telink_app/lib/features/auth/presentation/pages/login_page.dart

The login screen now has two buttons:
    [ Sign in ]                -> email + password
    [ Sign in with a passkey ] -> WebAuthn ceremony

Passkey sign-in flow:
    1. User taps "Sign in with a passkey"
    2. If the email field is empty, the browser shows a picker of all
       passkeys for this site (discoverable credential flow).
    3. Otherwise, the browser filters to that user's passkeys.
    4. User selects a passkey, verifies with biometric or device PIN.
    5. App sends the signed assertion to /auth/passkey/login/finish.
    6. Server verifies with the stored public key and issues tokens.

The button only appears on web. Mobile passkey support is Phase 1.5f2d.

Client-side WebAuthn uses the same WebAuthnClient as registration:

    lib/core/security/webauthn_client_web.dart

Error handling maps cryptic browser errors to friendly messages:
    NotAllowedError  -> "Passkey sign-in was cancelled"
    SecurityError    -> "Passkeys are not supported on this device"
    Other            -> "Passkey sign-in failed"

### Full passkey lifecycle (Phase 1.5f1 - 1.5f2c)

    Register -> List -> Sign in -> Delete

All four flows are implemented and tested. A user can create an account,
add a passkey, sign out, and sign back in without typing a password.

### Signing key encryption at rest (Session 1)

Implemented 2026-10-07.

Private JWKs are encrypted before being written to Postgres. Uses
AES-256-GCM with a 32-byte master key from the SIGNING_KEY_MASTER
environment variable.

Storage format:
    { "enc": "base64( iv(12) || ciphertext || tag(16) )" }

The `encrypted` boolean column marks whether the stored payload is
encrypted. Existing plaintext rows are migrated on the next boot:
SigningKeyService.ensureKeys() detects encrypted=false, encrypts the
JWK in place, and marks it encrypted.

Component:

    libs/core/src/security/crypto.service.ts
        encrypt(plaintext: string): string
        decrypt(payload: string): string

Rules:
    - Master key must be 32 bytes (base64-encoded in env)
    - IV is random per encryption (never reused)
    - GCM tag verified on decrypt (tamper detection)
    - Decrypted JWK lives only in process memory at boot

If SIGNING_KEY_MASTER is lost or rotated without re-encrypting first,
existing keys become unreadable. Back up the master key securely
(Hetzner Storage Box, offline copy). Phase 16 will add key rotation.

Verify with: `pnpm prisma studio` -> table `oidc_signing_keys` ->
column `private_jwk` should look like `{ "enc": "..." }`, not a raw JWK.

## 9.9 DPoP Device Trust (Session 3)

> Backend implemented 2026-10-07. Client implementation in Session 3b.

### What it does

DPoP (Demonstrating Proof of Possession, RFC 9449) binds every API request
to a private key that lives only on the client device. A stolen bearer
token is useless without the matching private key. PowerShell, curl, and
modified clients cannot produce valid proofs.

### How it works

1. On first login, the client generates an ECDSA P-256 keypair.
2. The private key stays on the device (IndexedDB on web, Keychain/Keystore
   on mobile). It is never transmitted.
3. The public key is sent to POST /auth/dpop/register and stored on the
   Session row (dpop_public_key_jwk).
4. Every API request includes a DPoP header: a JWT signed by the private
   key, containing:
     - htm: HTTP method (GET, POST, ...)
     - htu: HTTP path (/auth/me)
     - iat: issued-at timestamp
     - jti: unique ID for replay prevention
     - ath: SHA-256 hash of the bearer access token
5. JwtAuthGuard verifies the proof on every request (when DPOP_ENFORCED=true).

### Verification (DpopService.verify)

    - Header typ must be "dpop+jwt"
    - Header alg must be "ES256"
    - Header jwk must be an EC P-256 public key (private "d" part rejected)
    - Signature verified with jose.jwtVerify
    - Token age <= 60s
    - payload.htm === request.method
    - payload.htu path === request path
    - payload.ath === sha256(access_token) base64url
    - payload.jti is unseen (Redis SET NX with 120s TTL)
    - payload JWK matches the session's registered key

### Configuration

    DPOP_ENFORCED=false  (default)
        Proofs are verified if present. Missing proofs are allowed.
        Safe roll-out mode.

    DPOP_ENFORCED=true
        Proofs are required on all non-exempt routes. Missing or invalid
        proofs return 401.

### Exempt routes

Marked with @DpopExempt() decorator. Currently:
    POST /auth/dpop/register
    GET  /auth/dpop/status
    DELETE /auth/dpop

These must be reachable before the client can send proofs.

### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /auth/dpop/register | yes | Register public key for current session |
| GET  | /auth/dpop/status   | yes | Check registration + enforcement state |
| DELETE | /auth/dpop        | yes | Unregister (forces re-registration) |

### Data model

Session gained:
    dpopPublicKeyJwk  Json?  @map("dpop_public_key_jwk")

### Files

    libs/core/src/security/dpop.service.ts        verification
    libs/core/src/security/dpop.decorator.ts      @DpopExempt()
    libs/core/src/security/jwt-auth.guard.ts      enforcement point
    libs/modules/auth/src/dpop.controller.ts      3 endpoints

### Why not full OAuth DPoP?

Full RFC 9449 makes oidc-provider issue DPoP-bound tokens directly. That
would require modifying oidc-provider, which is a large migration we are
deferring (Session 1.5b2).

We instead verify proofs at the API layer, on top of standard bearer
tokens. The security property is the same: possession of the private key
is required for every request.

### Rollout plan

    1. Deploy with DPOP_ENFORCED=false (this release)
    2. Ship client DPoP support (Session 3b)
    3. Monitor adoption: /auth/dpop/status returns registered=true
    4. Flip DPOP_ENFORCED=true when adoption is high enough
    5. Old clients that cannot register a key get 401

### How to modify

- Change proof max age: edit MAX_AGE_SEC in dpop.service.ts (default 60s)
- Change jti replay window: edit JTI_TTL_SEC (default 120s)
- Enable enforcement: DPOP_ENFORCED=true in .env
- Add an exempt route: decorate the handler with @DpopExempt()
- Add a second key algorithm: extend the alg check in DpopService

### Limitations

- Only ES256 (ECDSA P-256) supported. RSA and Ed25519 are not.
- Nonce challenge flow (server-issued nonces) is not implemented. jti
  uniqueness is the replay defense.
- Proof-of-possession applies to our API only. The OIDC endpoints still
  use standard bearer auth.




  ### Client implementation (Session 3b)

File:
    telink_app/lib/core/security/dpop_client_web.dart   (web)
    telink_app/lib/core/security/dpop_client_stub.dart  (non-web)

Key storage:
    IndexedDB, database "telink-dpop", object store "keys",
    single record keyed by "current".

Generation:
    1. crypto.subtle.generateKey(ECDSA, P-256, extractable=true)
    2. Export public JWK (persisted).
    3. Export private JWK, re-import as non-extractable
       (extractable=false, keyUsages=["sign"]).
    4. Store the non-extractable handle + public JWK in IndexedDB.

After step 3, the private key bytes cannot be read back from JS. Even if
XSS runs on the page, it can only sign with the key, not exfiltrate it.

Request signing (Dio interceptor in dio_client.dart):
    For every authenticated request except the exempt list, add:
        DPoP: <signed JWT>
    The JWT has typ=dpop+jwt, alg=ES256, jwk=<public>, and payload with
    htm, htu, iat, jti, ath.

Exempt paths (client-side):
    /auth/dpop/* (registration itself)
    /oidc/*
    /auth/signup/*
    /auth/login
    /auth/refresh

Verification status (as of 2026-10-07):
    DPOP_ENFORCED=false: browser works, curl works.
    DPOP_ENFORCED=true:  browser works, curl gets 401.

### Known gap: token refresh

Access tokens expire after 15 minutes. The Dio interceptor does NOT
automatically call /auth/refresh on 401 yet. When a token expires, the
user must log in again.

Fix (next session): add a 401 interceptor that:
    1. Detects 401 with body code UNAUTHORIZED
    2. Calls POST /auth/refresh with the stored refresh token
    3. Stores the new tokens
    4. Retries the original request once
    5. On refresh failure, clears tokens and forces re-login


    ### Auto-refresh on 401 (Session 3c)

The Dio client automatically refreshes the access token when it expires.

Flow:
    1. Request fails with 401.
    2. DioClient's onError interceptor fires.
    3. If the path is a non-auth endpoint and the request has not
       already been retried, the interceptor triggers a refresh.
    4. Concurrent 401s coalesce into a single refresh call.
    5. On success, the original request is retried once with the new
       token. Its DPoP proof is re-signed with the new ath.
    6. On refresh failure (invalid/revoked/replayed refresh token),
       tokens are cleared and the user is sent to the login screen.

Bypass list (no refresh triggered):
    /auth/login, /auth/refresh, /auth/signup/*, /auth/dpop/*, /oidc/*

Coalescing:
    DioClient keeps a `_refreshFuture` while a refresh is in-flight.
    All concurrent 401s await the same future. Verified by test:
    two parallel requests, one POST /auth/refresh, two retries.

Retry protection:
A request carries a private flag in its Dio options after the first
retry attempt (`extra['_auth_retried'] = true`). This prevents an
infinite loop if the refresh succeeds but the retried request still
returns 401 - for example, if the server-side session was revoked
between the refresh and the retry.

Token clearing rules:
Tokens are cleared from secure storage only when the API returns a
real authentication failure (HTTP 401 or 403) that the interceptor
cannot recover from.

Tokens are NOT cleared for:
  - Cancelled requests (user refreshed the tab or navigated away)
  - Connection errors (device offline)
  - Request/receive timeouts
  - Server-side errors (HTTP 5xx)
  - Any other transient failure

Rationale: a transient failure is not proof that the credentials are
invalid. Clearing on transient errors would log the user out every
time the network hiccups.

### Known behavior after this change

    - Access token TTL 15 min: silent, user never sees it expire.
    - Refresh token TTL 30 days, rotated on every use: a user who
      returns after weeks still gets a new session without re-login
      as long as the refresh token is still valid.
    - If refresh fails: the user is logged out cleanly, not silently.
## 9.10 Account Recovery (Session 4a)

> Backend implemented 2026-10-08. Mobile UI in Session 4b.

### What it does

Users generate ten one-time recovery codes. If they lose both their
password and their passkeys, they can reset the account with one code.

### How the codes work

- 10 codes, each 12 characters
- Alphabet excludes 0/O/1/I/L to avoid transcription errors
- Hashed with Argon2id before storage (like passwords)
- Each code is single-use
- Generating new codes invalidates all old ones

Codes are displayed to the user exactly once. The server never stores
the plaintext form.

### Flow

Generate (authenticated):
    POST /auth/recovery/generate
    -> { codes: ["ABCD-EFGH-JKLM", ...] }
    Also emails a copy to the user.
    Replaces any existing codes.

Status:
    GET /auth/recovery/status
    -> { total, remaining, generatedAt }

Reset (public, two steps):
    Step 1: POST /auth/recovery/verify
        Body: { email, code }
        -> { resetToken }  (valid 10 minutes)
        Rate limit: 5 attempts per hour per email
        Does NOT consume the code yet.

    Step 2: POST /auth/recovery/complete
        Body: { resetToken, newPassword }
        -> { accessToken, refreshToken, user, profile }
        Consumes the matched code.
        Revokes all existing sessions and refresh tokens.
        Signs the user in with fresh tokens.
        Sends a notification email.

### Data model

model RecoveryCode:
    id           uuid PK
    userId       uuid FK -> User, onDelete Cascade
    codeHash     string (Argon2id)
    usedAt       datetime? (set when consumed)
    usedFromIp   string?  (for forensics)
    createdAt    datetime

Index: (userId, usedAt) for fast "unused codes for user" queries.

### Rate limits

    generate:     per-user throttle via @nestjs/throttler
    verify:       5 attempts per hour per email (Redis)
    complete:     single-use resetToken, 10-minute window

The Redis counter is cleared after a successful complete so legitimate
users are not locked out.

### Security events

    auth.recovery.codes_generated
    auth.recovery.failed
    auth.recovery.completed

All appear in /admin/security-events.

### Why this matters

Without recovery, a user who forgets their password and loses their
passkey is locked out permanently. This is a support nightmare and a
churn driver. Recovery codes solve it without compromising the passkey
security model: the codes ARE the second factor the user already
possesses (physical or stored securely offline).

### Interaction with DPoP

/auth/recovery/* is exempt from DPoP enforcement because the user is
not yet authenticated with a session when they call verify / complete.
Once they complete, the fresh session gets a new DPoP key on next
client boot.

### Constants

    RECOVERY_CODE_COUNT          = 10
    RECOVERY_CODE_LENGTH         = 12
    RECOVERY_RESET_TOKEN_TTL_S   = 600  (10 minutes)
    RECOVERY_ATTEMPT_WINDOW_SEC  = 3600 (1 hour)
    RECOVERY_MAX_ATTEMPTS        = 5
    RECOVERY_ALPHABET            = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

### How to modify

- Change code length: edit RECOVERY_CODE_LENGTH (12 works well)
- Change attempts before lockout: edit RECOVERY_MAX_ATTEMPTS
- Change reset window: edit RECOVERY_RESET_TOKEN_TTL_S
- Add email delivery: already wired to the standard EmailSender
- Add SMS delivery: add an SmsService call in RecoveryService.verify

### Mobile UI (Session 4b)

Files:
    telink_app/lib/features/profile/presentation/pages/recovery_codes_page.dart
    telink_app/lib/features/auth/presentation/pages/forgot_password_page.dart

Entry points:
    Profile -> Security -> Recovery codes
    Login screen -> "Forgot password?" link

Screens:
    1. Recovery codes page
       - Shows total/remaining/generated-at
       - "Generate codes" button (or "Regenerate" if any exist)
       - Confirmation dialog before regenerating
       - On success, a modal shows the 10 codes formatted XXXX-XXXX-XXXX
       - "Copy all" copies to clipboard (auto-clear after 60s)
       - "I've saved them" closes the modal
       - Codes never shown again

    2. Forgot password page (two-step)
       - Step 1: email + recovery code -> reset token
       - Step 2: new password + confirm -> completes reset
       - On success: signs in with fresh tokens, navigates to home
       - Rate limit shown as "Too many attempts. Try again later."

    3. Logout confirmation
       - Tap logout icon -> "Sign out?" dialog
       - Cancel keeps session. Confirm signs out.

### Notes

    - The recovery codes dialog uses SelectableText so users can copy
      individual codes if needed.
    - The clipboard auto-clear logic (ClipboardService) is reused from
      Phase 1.5e.
    - Password rules on the reset screen match signup exactly.

## 9.11 Step-Up Verification (Session 5a + 5b)

> Backend: 2026-10-08. Mobile UI: 2026-10-08.

### What it does

Before certain high-risk actions, the user must prove they are the
original account owner using two independent factors:

    1. Device biometric (fingerprint, Face ID, Windows Hello)
    2. Security questions (2 of 3, chosen by the user at enrollment)

On success, the session is marked "elevated" for 5 minutes. During
that window, high-risk actions are unlocked without re-prompting.

### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /auth/stepup/questions/enroll | yes | Submit 3 questions + answers |
| GET  | /auth/stepup/questions        | yes | Get questions (no answers) |
| GET  | /auth/stepup/status           | yes | Enrolled? Elevated? |
| POST | /auth/stepup/verify           | yes | Answer 2 of 3 -> elevated |
| POST | /auth/stepup/biometric        | yes | Record biometric factor |
| POST | /auth/stepup/clear            | yes | End elevated session |

### Elevated token

Stored in Redis:
    key: stepup:elevated:<sessionId>
    value: { userId, verifiedAt, factors }
    TTL: 300s

The elevated state is per-session, not per-user. Logging out, revoking
a session, or clearing manually ends the elevation.

### High-risk endpoints protected (when STEPUP_ENFORCED=true)

    POST   /auth/recovery/generate       (viewing/generating codes)
    POST   /auth/passkey/register/begin  (adding a passkey)
    POST   /auth/passkey/register/finish
    DELETE /auth/passkey/:id             (removing a passkey)
    DELETE /auth/sessions                (revoke all others)

### Data model

model SecurityQuestion:
    id            uuid PK
    userId        uuid FK -> User, onDelete Cascade
    questionKey   string  (e.g. "first_pet")
    questionText  string? (human-readable question)
    answerHash    string  (Argon2id)
    createdAt     datetime
    updatedAt     datetime

Unique: (userId, questionKey). Index: (userId).

Answers are normalized before hashing: trimmed, lowercased, whitespace
collapsed. This makes "Rex", " REX ", and "rex" all match.

### Constants

    STEPUP_ELEVATED_TTL_SEC     = 300   (5 min)
    STEPUP_QUESTION_COUNT       = 3
    STEPUP_REQUIRED_ANSWERS     = 2
    STEPUP_ANSWER_MIN_LENGTH    = 2
    STEPUP_ANSWER_MAX_LENGTH    = 200
    STEPUP_MAX_ATTEMPTS_PER_HOUR = 5

### Configuration

    STEPUP_ENFORCED=false  (default)
        Verification is verified when present, but not required.
        Safe roll-out mode.

    STEPUP_ENFORCED=true
        High-risk routes return 403 without an elevated token.

### Mobile UI

Files:
    lib/features/profile/presentation/pages/bio_verification_page.dart
    lib/features/profile/presentation/pages/security_questions_page.dart
    lib/features/profile/presentation/pages/security_overview_page.dart
    lib/features/profile/presentation/widgets/coming_soon_sheet.dart
    lib/features/profile/presentation/widgets/stepup_verify_dialog.dart
    lib/features/profile/presentation/stepup_actions.dart

Bio Verification page shows:

    Real, available now:
      - Device biometric (this browser/device)
      - Security questions (enroll + verify)

    Coming soon (mobile build):
      - Hand palmprint
      - Face liveness
      - Vein mode (experimental)
      - Iris scan

Each "coming soon" card opens a bottom sheet explaining what the
feature will do, how it will work, and which tools it will use. No
fake functionality - the user sees the honest roadmap.

Reference: MEMORY_BIOMETRICS.md at project root for full details.

### How to modify

- Change elevation TTL: edit STEPUP_ELEVATED_TTL_SEC
- Change required answers: edit STEPUP_REQUIRED_ANSWERS
- Add a high-risk endpoint: decorate with @RequireStepUp() and
  @UseGuards(JwtAuthGuard, StepUpGuard)
- Change question list: edit _availableQuestions in the mobile
  security_questions_page.dart (server stores what the client sends)
- Add a mock card: add a _MockCard with a new ComingSoonSheet


### Custom questions (Session 5b addendum)

Users can pick from the 10 built-in questions OR write their own.
Custom questions have questionKey "custom_0", "custom_1", "custom_2".
Server stores whatever the client sends.

### Change-lock (Session 5b addendum)

First-time enrollment of security questions is always allowed (no
questions exist yet).

Changing existing questions requires step-up verification first:

    POST /auth/stepup/questions/enroll
    Guard: StepUpGuard + @RequireStepUpIfEnrolled()
    Behavior: If user already has 3 questions, the guard requires an
              elevated session. Otherwise it allows.

This prevents an attacker with a stolen session from quietly changing
the questions. They would need to answer 2 of the existing 3 first.

### Client-side step-up prompts

The client calls `requireStepUp()` before issuing the API request for
any high-risk action. Flow:

    1. Client checks /auth/stepup/status (elevated?)
    2. If elevated, proceed
    3. If not, show "Confirm it is you" dialog
    4. User answers 2 of 3 questions
    5. On success, elevated for 5 min
    6. Then issue the API request

The backend also enforces step-up via StepUpGuard, so a modified
client cannot bypass the check. Defense in depth.

High-risk actions with client prompts:
    - Recovery codes: generate/regenerate
    - Passkeys: add, remove
    - Sessions: revoke all others (client prompt pending)


### Re-enrollment UX (Session 5b final)

When the user revisits Security Questions:

    - Their 3 existing questions are pre-selected
    - Answer fields are empty with placeholder
      "Leave blank to keep current answer"
    - The user can change just one field and leave the others blank
    - Server side: empty answer means "keep the existing hash
      for that questionKey"
    - If the user picks a different question, an answer is required
    - If the user clears a custom question and picks a new one,
      the new answer is required

Server behavior (POST /auth/stepup/questions/enroll):

    1. Read existing questions for the user
    2. Validate every slot (key present, unique across slots)
    3. For each slot:
        - If answer provided -> hash with Argon2, use new hash
        - If answer empty AND questionKey exists already -> keep
          old hash
        - If answer empty AND key is new -> reject with 400
    4. Wipe old rows, insert new rows
    5. Response includes { ok, count, updated, kept }

### Elevated TTL

    STEPUP_ELEVATED_TTL_SEC = 15 * 60 (raised from 5 min)

Reason: 5 minutes was too short for multi-step flows like "add passkey
then verify it appears" then "generate recovery codes". 15 minutes
covers a realistic session of high-risk work without re-prompting
mid-flow.

### Passkey scope (one per device)

Per WebAuthn spec, a passkey is unique to (user, RP, authenticator).
The same user cannot create two passkeys on the same physical
authenticator. To add a second, the user must use a different device
or a hardware security key.

The client sends excludeCredentials with all existing credential IDs,
so the authenticator itself refuses to create a duplicate. The
failure is surfaced to the user as "failed to register". This is
correct - it prevents silent duplication.

### Client-side step-up ordering (Session 5b fix)

Before: step-up dialog appeared AFTER the name dialog, causing the
user to enter a name and then be blocked.

After: step-up runs FIRST, then the name dialog opens. The elevated
token is fresh for the whole flow.


### Session restore and splash (Session 5c final)

Splash page:
    App starts at /splash. Redirect logic does NOT decide between
    welcome and home until auth state resolves. This eliminates the
    welcome-screen flicker on cold start.

Robust session restore:
    AuthNotifier.build() retries the /auth/me call up to 3 times on
    transient failures (cancel, timeout, connection error, 5xx).
    Tokens are only cleared on a real 401 or 403. Reloads, cancel
    errors, and network blips no longer log the user out.

Passkey login UX:
    Below "Sign in with a passkey" is a hint:
    "A passkey is not a password. Your browser will ask you to use
    Windows Hello, a security key, or your phone."

    Errors are mapped by describePasskeyError() to short friendly
    messages. Unknown-passkey cases show:
    "This passkey is not registered with any Telink account on this
    device." plus a dialog offering password login and re-registration.


## 10. OIDC Provider (Phase 1.5+)

Added in Phase 1.5a, hardened in Phase 1.5b1. Mounted at /oidc.

### What it is

A self-hosted OIDC (OpenID Connect) provider running inside the same NestJS
process. It is NOT a third-party service - it is our own code, using the
@replit/oidc-provider library (CommonJS fork of oidc-provider v8).

### Why it exists

- Standard token issuance (RFC 6749, OIDC Core)
- Standard refresh token rotation with replay detection (RFC 9700, Phase 1.5c)
- Future passkey support (Phase 1.5d)
- Future TOTP 2FA (Phase 1.5d)
- Bank-grade audit and token management

### Where it lives

```
libs/modules/oidc/src/
  oidc.module.ts          - NestJS module, wires providers
  oidc.service.ts         - owns the oidc-provider instance
  oidc.controller.ts      - mounts provider at /oidc/*
  oidc-prisma.adapter.ts  - persistence layer for OIDC state
  signing-key.service.ts  - RS256 keypair (auto-generated on first boot)
```

### Endpoints

All under `/oidc/`:

| Path | Purpose |
|---|---|
| /.well-known/openid-configuration | Discovery document |
| /jwks | Public keys for token verification |
| /auth | Authorization endpoint (Phase 1.5b2) |
| /token | Token endpoint (Phase 1.5b2) |
| /me | Userinfo endpoint |
| /session/end | Logout endpoint |
| /token/introspection | Token introspection (admin) |
| /token/revocation | Token revocation (admin) |

### Data model

```prisma
model OidcPayload {
  id         String    @map("id")
  modelName  String    @map("model_name")
  payload    Json
  grantId    String?   @map("grant_id")
  userCode   String?   @map("user_code")
  uid        String?   @map("uid")
  expiresAt  DateTime? @map("expires_at")
  consumedAt DateTime? @map("consumed_at")

  @@id([id, modelName])
  @@index([modelName])
  @@index([grantId])
  @@index([uid])
  @@index([expiresAt])
  @@map("oidc_payloads")
}

model OidcSigningKey {
  id         String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  kid        String    @unique
  alg        String    @default("RS256")
  publicJwk  Json      @map("public_jwk")
  privateJwk Json      @map("private_jwk")
  active     Boolean   @default(true)
  createdAt  DateTime  @default(now()) @map("created_at")
  rotatedAt  DateTime? @map("rotated_at")

  @@index([active])
  @@map("oidc_signing_keys")
}
```

**Critical**: `privateJwk` must NEVER be exposed to any client. Only the
signing key service reads it, and only at boot. For production, wrap it with
envelope encryption (AWS KMS or HashiCorp Vault) - see Phase 16.

### Configuration

| Env var | Purpose | Default |
|---|---|---|
| OIDC_ISSUER | The issuer URL, must match what clients use | http://127.0.0.1:3000/oidc |
| OIDC_BFF_SECRET | Client secret for the BFF (added in 1.5b2) | dev-only |

### Signing key rotation (Phase 1.5d)

1. Generate new keypair, insert with `active = true`
2. Mark previous key `active = false`, `rotatedAt = now()`
3. Keep old key for verification window (e.g. 30 days)
4. Delete keys older than the verification window

### Security notes

- Cookies signed with JWT_SECRET
- PKCE required for all clients
- Tokens live in `oidc_payloads` and are consumed atomically
- `privateJwk` is plain JSON in Postgres - production must wrap with envelope encryption

### How to modify

- Change token TTL: edit `ttl` block in `oidc.service.ts`
- Add a scope: add to `scopes` array and to claims if it maps to claims
- Add a client: add to `clients` array (production: move to DB)
- Disable a feature: toggle in `features` block
- Rotate signing key: (Phase 1.5d) call `SigningKeyService.rotate()`

## 11. Changelog

- **2026-10-11** â€” Delete-account step-up enforcement. `DELETE /auth/account` now uses `StepUpGuard` + `@RequireStepUp()`; requires an elevated session. Mobile `delete_account_page.dart` calls `requireStepUp()` before the destructive dialog. Fixed stale Riverpod cache: `requireStepUp` now calls `ref.invalidate(stepUpStatusProvider)` before reading, so a previous session's elevated state can't leak into a new one. Verified end-to-end on web and phone.
- **2026-10-09** - Session 5c final polish: splash screen eliminates welcome-flash on cold start. Session restore retries transient failures up to 3x. Passkey error messages mapped to friendly text. Passkey login hint added. Login activity log page and backup passkey banner shipped earlier in the session.
- **2026-10-08** - Session 5b complete: Bio Verification page with real (device biometric + security questions) and mock (hand palmprint, face liveness, vein mode, iris) cards. Custom security questions allowed. Partial re-enrollment: change one slot without re-filling all. Elevated TTL raised to 15 min. Step-up prompts on recovery codes and passkey add/delete. Coming-soon bottom sheets reference MEMORY_BIOMETRICS.md. 64/64 backend e2e pass.
- **2026-10-08** - Session 5b polish: custom security questions allowed, change-lock requires step-up when already enrolled, client-side step-up prompts on recovery generate and passkey add/delete. Bio Verification page, security overview, coming-soon cards for hand/face/vein/iris. Backend step-up e2e tests: 64/64 pass.
- **2026-10-08** - Session 5b: Mobile step-up UI. Bio Verification page with real (device biometric + security questions) and mock (hand palmprint, face liveness, vein mode, iris) cards. Security questions enroll + verify screens. Security overview dashboard. Step-up dialog triggered before high-risk actions. Coming-soon bottom sheets reference MEMORY_BIOMETRICS.md. All info-level lint warnings cleaned.
- **2026-10-08** - Session 4b: Recovery codes UI + forgot password flow + logout confirmation. Profile -> Security -> Recovery codes page. Two-step reset flow from login screen. Logout now asks for confirmation. Full recovery lifecycle works end-to-end on web.
- **2026-10-08** - Session 4a: Account recovery backend. 10 one-time codes per user, hashed with Argon2id, two-step reset flow with 10-minute reset token. All sessions revoked on successful recovery. New RecoveryCode model and 4 endpoints (/generate, /status, /verify, /complete). Rate limited to 5 attempts/hour per email. Recovery emails sent on generate and complete. 8 new e2e tests. 55/55 e2e pass. Test env overrides added via test/setup-env.ts.
- **2026-10-08** - Session 3c: Auto-refresh on 401. Dio interceptor detects expired access tokens, calls /auth/refresh, re-signs DPoP, retries the original request. Concurrent 401s coalesce into a single refresh. Tokens are only cleared on genuine 401/403, not on cancel/offline/5xx. Verified: 2 parallel requests â†’ 1 refresh â†’ both retry â†’ 200.
- **2026-10-07 (night)** - Session 3b: DPoP client. Browser generates ECDSA P-256 key, stores in IndexedDB as non-extractable, signs every request via Dio interceptor. Verified: with DPOP_ENFORCED=true, the browser works normally and PowerShell gets 401 "DPoP proof required". This is RFC 9449 proof-of-possession. Known gap: no automatic token refresh on 401.
- **2026-10-07 (evening)** - Session 3a: DPoP backend. Proof-of-possession verification (RFC 9449, ES256). New DpopService, DpopController, JwtAuthGuard enforcement. Session gained dpopPublicKeyJwk. Redis jti replay prevention. DPOP_ENFORCED=false by default. 9 new e2e tests. 46/46 e2e pass.
- **2026-10-07 (day)** - Session 2: IP-based geolocation. Server resolves client location from IP using DB-IP Lite (self-hosted MaxMind format). Client-supplied x-geo-lat/lng headers are now ignored. Impossible-travel detection is now spoof-resistant. New GeoService. 21/21 unit, 37/37 e2e pass.
- **2026-10-07 (day)** - Session 1: OIDC signing keys encrypted at rest with AES-256-GCM. Master key from SIGNING_KEY_MASTER env. Existing keys migrated on first boot. New CryptoService (5 unit tests). 21/21 unit, 34/34 e2e pass.
- **2026-10-07 (morning)** - Phase 1.5f2c: Sign in with passkey on web. Login screen now offers both password and passkey. Uses discoverable credentials when the email field is empty. Full passkey lifecycle (register, list, sign in, delete) is now complete on web. Mobile support deferred to 1.5f2d.
- **2026-10-06 (night)** - Phase 1.5f2b: Passkey registration UI working on web. Uses Chrome DevTools virtual authenticator for testing. Server-side user verification made optional (spec-aligned). Full CRUD: add, list, delete. All 34 backend e2e tests still pass.
- **2026-10-06 (night)** - Phase 1.5f2a: WebAuthn viability probe added at /debug/webauthn. Confirms SRWare Iron exposes WebAuthn APIs. Platform authenticator unavailable on dev machine, so passkey UI deferred to mobile build (Phase 1.5f2b). Backend (1.5f1) remains complete.
- **2026-10-06 (evening)** - Phase 1.5f1 complete. Passkeys (WebAuthn) backend: registration, login, list, delete. Uses @simplewebauthn/server@11. 6 new e2e tests. All 34 e2e pass. Mobile UI (Face ID / fingerprint prompt) deferred to Phase 1.5f2.
- **2026-10-06 (afternoon)** - Phase 1.5e complete. Mobile hardening: clipboard auto-clear, in-memory wipe on long background, secure storage audit, certificate pinning (config), jailbreak/root detection, screen capture prevention, anti-debug signal. Four features active on web; all seven active on mobile release builds. Flutter analyze clean, tests pass.
- **2026-10-06 (day)** - Phase 1.5d5 complete. Account lockout via Redis: 5 failed logins within 15 min locks the account for 15 min. Fails open on Redis errors so a cache outage never blocks auth. `LOCKOUT_DURATION_SEC` read at call time so tests can override. 4 new e2e tests. All 28 e2e pass.
- **2026-10-06 (morning)** - Phase 1.5d4 complete. Impossible travel detection via x-geo-lat/x-geo-lng headers. New event `auth.login.impossible_travel` with distance, elapsed time, and implied speed. Alert email sent. Thresholds: 900 km/h, 500 km minimum distance. 3 new e2e tests.
- **2026-10-06 (early)** - Phase 1.5d3 complete. Device identity via x-device-id header. New-device detection prefers device id over User-Agent. Added `details.detectionMethod` to `auth.login.new_device` events. 5 new e2e tests.
- **2026-10-05 (very late)** - Phase 1.5d2b complete. Login alert emails on new device. Every login (success/failure) written to security_events. POST /auth/login now returns isNewDevice. Detects new device by User-Agent until Phase 1.5d3.
- **2026-10-05 (night)** - Phase 1.5d2a complete. Session management endpoints: GET /auth/sessions, DELETE /auth/sessions/:id, DELETE /auth/sessions. Access token JWT now includes sessionId claim. Verified: 5 sessions listed with isCurrent flag, targeted revoke works, "revoke all others" works (revoked 6, 1 remains).
- **2026-10-05 (night)** - Phase 1.5c complete. Refresh tokens are opaque, stored hashed, rotated on every use. Replay detection revokes the entire session atomically. New tables refresh_tokens + security_events. POST /auth/refresh added. RFC 9700 compliant.
- **2026-10-05 (late)** - Phase 1.5d1 complete. Audit log is now readable via /admin/security-events. HMAC signature verification available at /admin/security-events/:id/verify. Role system added: user/support/moderator/admin/super_admin. RolesGuard enforces role checks. Users table gained role column.
- **2026-10-05 (evening)** - Phase 1.5b1 complete. OIDC provider uses Prisma-backed persistence (oidc_payloads) and stores a real RS256 keypair in oidc_signing_keys. Both dev-only warnings gone. State survives restarts. 16/16 tests pass (2 new OIDC smoke tests).
- **2026-10-05** - Phase 1.5a complete. OIDC provider mounted at /oidc. Discovery endpoint + JWKS live. Uses @replit/oidc-provider@8.8.0. No user-facing change yet. Existing /auth/* routes untouched.
- **2026-10-05** - Auth rework begins. Adding OIDC provider foundation. No user-facing change yet.
- **2026-10-04** - Email+password rework complete. Phone + email + password signup. 10/10 unit, 10/10 e2e.
- **2026-10-03** - Initial auth (phone OTP) replaced with new schema.
```

## FILE: docs/features/_template.md  (1001 bytes)
```md
# <Feature name>

> One-line summary of what this feature does and why it exists.

**Owner:** (module / directory)
**Depends on:** (other features)
**Depended on by:** (other features)

---

## 1. Overview

What the feature does, in plain language. What problem it solves. Who uses it.

## 2. Architecture

How it's built. Which modules. What talks to what. Diagram if helpful.

## 3. Data model

Prisma models, fields, indexes, relations. Copy the real schema.

## 4. API

Every endpoint: method, path, input, output, errors. Include examples.

## 5. Security

Threat model. Authentication. Authorization. Rate limits. Audit events. Known
weaknesses and mitigations.

## 6. Configuration

Env vars, feature flags, external dependencies.

## 7. Testing

What's tested. How to run the tests.

## 8. How to modify

Common changes: how to add a field, how to change a rule, how to add an endpoint.
Step-by-step.

## 9. Changelog

Every change, newest first. Format: `YYYY-MM-DD â€” what changed â€” why`.
```

## FILE: handoff.md  (23202 bytes)
```md
# Telink â€” Complete Handoff for the Next AI Session

> **Read this entire file before doing anything.** It contains:
> 1. What the project is (product + architecture)
> 2. What's been built from the very beginning
> 3. Current state (exact)
> 4. What remains â€” 5 specific tasks with plans
> 5. Profile completion field list (complete, from user)
> 6. Roadmap phases
> 7. Constraints, environment, testing setup
> 8. Known issues + workarounds
> 9. Recommended next action

---

## 1. What Telink is

Mobile-first professional network + local utilities. **Tunisia first**, expandable to Morocco, Algeria, France, Gulf.

**Product:**
- 3 tabs only: **Home** (feed, map preview, News 24, jobs, network) / **Phone** (dialer, SMS reader, contacts, messages, favorites) / **Profile** (fiche with 5 sub-tabs: general, contact, medical [admin-only], call/sms, settings)
- Progressive onboarding **inside Profile** â€” never blocks app access
- Jobs = post + discover only (no hire flow in v1)
- SMS = OTP only (no SMS between users)
- Contacts = hybrid hash match (no upload)
- Visitor analytics = count only
- Arabic primary (RTL) + French + English

**Not in product:**
- No third-party auth services (no Auth0, no Google, no Okta)
- No external AI services
- No paid services except: Hetzner server, Apple/Play developer accounts, Vonage SMS

## 2. Architecture
telinke/
â”œâ”€â”€ telink_api/ NestJS backend (modular monolith)
â”‚ â”œâ”€â”€ apps/api HTTP + WebSocket API (port 3000)
â”‚ â”œâ”€â”€ apps/workers BullMQ workers (not yet used)
â”‚ â”œâ”€â”€ apps/admin-cli Operator CLI
â”‚ â”œâ”€â”€ libs/core Shared kernel: config, Prisma, Redis, audit, errors, crypto, geo, security, email
â”‚ â”œâ”€â”€ libs/modules/ Feature modules: auth, users, oidc, ...
â”‚ â””â”€â”€ prisma/ Schema (30+ models, 7 schemas), migrations, seed
â”œâ”€â”€ telink_app/ Flutter mobile + web
â”‚ â””â”€â”€ lib/
â”‚ â”œâ”€â”€ core/ env, network, storage, routing, security, i18n, theme, widgets
â”‚ â”œâ”€â”€ features/ auth, feed, map, news, search, phone, profile, messages, jobs, notes, alarms, notifications
â”‚ â””â”€â”€ shared/ MainShell (3-tab navigation)
â”œâ”€â”€ telink_admin/ Next.js 14 admin (not yet started)
â”œâ”€â”€ docs/
â”‚ â””â”€â”€ features/
â”‚ â””â”€â”€ auth.md Full auth documentation
â””â”€â”€ .github/
â””â”€â”€ workflows/
â””â”€â”€ flutter-build.yml CI: builds APK + uploads to Appetize

text

**Tech stack (locked):**

| Layer | Tech |
|---|---|
| Mobile | Flutter 3.35+, Riverpod, GoRouter, Dio, flutter_secure_storage, MapLibre (later) |
| Backend | NestJS 10, TypeScript strict, Prisma 5.20, PostgreSQL 16 (Supabase in dev), Redis (Upstash), BullMQ, Meilisearch (later), MinIO (later) |
| Auth | Custom JWT + DPoP (RFC 9449) + passkeys (WebAuthn, @simplewebauthn) + step-up (questions + biometric) |
| Crypto | Argon2id (@node-rs/argon2), AES-256-GCM for OIDC keys, HMAC-SHA256 for audit |
| Admin | Next.js 14 (not built yet) |
| CI | GitHub Actions â†’ release APK â†’ Appetize.io |
| Deploy (target) | Hetzner + Cloudflare free + Caddy |

## 3. What has been built (from day 1 to now)

### Phases completed

| Phase | What | Status |
|---|---|---|
| 0 | Foundation: NestJS monorepo, Postgres, Redis, `/health` | âœ… |
| 1 | Auth (all sub-phases â€” see Â§4) | âœ… |
| 2 | Mobile auth flow (signup, login, OTP, home) | âœ… tested on real phone |
| 3 | Users + Profile (basic: name, headline, bio, work) | âœ… |
| 4 | Feed | âŒ next |
| 5â€“17 | (see Â§7) | âŒ |

### Auth sub-phases completed (Phase 1 detailed)

| Sub-phase | What | Verified |
|---|---|---|
| 1.5a | OIDC provider mounted at `/oidc` (via `@replit/oidc-provider`) | âœ… discovery + JWKS live |
| 1.5b1 | Prisma-backed OIDC adapter + RS256 keys (encrypted at rest) | âœ… |
| 1.5c | Refresh token rotation + replay detection (RFC 9700) | âœ… atomic CAS |
| 1.5d1 | Audit log surface + role-based access | âœ… `/admin/security-events` |
| 1.5d2a | Session management (list, revoke one, revoke all others) | âœ… |
| 1.5d2b | Login alerts on new device | âœ… email sent |
| 1.5d3 | Device identity via `x-device-id` | âœ… preferred over UA |
| 1.5d4 | Impossible travel detection (IP-based, DB-IP Lite) | âœ… |
| 1.5d5 | Account lockout (Redis, fails open) | âœ… |
| 1.5e | Mobile hardening (clipboard wipe, background wipe, storage audit, cert pinning config, screen capture, anti-debug) | âœ… code written; activates on mobile build |
| 1.5f1 | Passkeys backend (register, login, list, delete) | âœ… 6 endpoints |
| 1.5f2a | WebAuthn viability check | âœ… |
| 1.5f2b | Passkey registration UI (web) | âœ… works |
| 1.5f2c | Passkey sign-in UI (web) | âœ… works |
| S1 | Signing key encryption (AES-256-GCM) | âœ… |
| S2 | IP-based geolocation (DB-IP Lite, self-hosted) | âœ… |
| S3a | DPoP backend (RFC 9449, ES256) | âœ… |
| S3b | DPoP client (web â€” ECDSA P-256 in IndexedDB) | âœ… |
| S3c | Auto-refresh on 401 (with coalescing) | âœ… |
| S4a | Account recovery backend (10 codes, two-step reset) | âœ… |
| S4b | Recovery codes UI + forgot password flow + logout confirmation | âœ… |
| S5a | Step-up verification backend (security questions + elevated token) | âœ… |
| S5b | Bio Verification page + Security overview + Login activity + backup passkey banner | âœ… |
| S5c | Splash screen, robust session restore, passkey error mapping | âœ… |
| S6 | Active sessions UI + mobile passkey coming-soon sheet | âœ… just added |

**Test count:** 64/64 backend e2e + 21/21 backend unit + 1/1 mobile widget test.

### What's actually deployed

- Backend runs locally on user's PC (port 3000)
- Backend exposed to phone via `adb reverse tcp:3000 tcp:3000`
- Mobile app installed on user's real Android phone
- Mobile build produces release APK via GitHub Actions, artifact downloadable
- Mobile app can reach backend via localhost (adb reverse)
- Login, profile view, profile edit, session management, recovery codes, step-up, login activity, passkeys (partial) all work on the phone

### What's verified working

- Password signup + login (phone + email + password, email OTP)
- Passkeys on web (register + sign in)
- Passkey registration backend (mobile UI missing â€” coming soon sheet shows)
- DPoP on web (mobile uses stub)
- Refresh token rotation + replay detection
- Session management (list, revoke one, revoke all others)
- Login alerts
- Impossible travel (tested with Tunis â†’ Paris)
- Account lockout (5 failed logins = 15 min lock)
- Recovery codes (generate, verify, complete reset)
- Security questions (enroll, verify)
- Step-up verification (biometric placeholder + 2 of 3 questions â†’ 15 min elevated)
- Login activity log
- Backup passkey prompt

### What's NOT verified (code exists, not tested end-to-end)

- Mobile DPoP (stub returns null â€” server DPoP enforcement must be off)
- Mobile passkeys native prompt (needs `passkeys` package)
- Cert pinning on mobile (config present, not active)
- Screen capture prevention (stub)
- Jailbreak detection (stub)
- Clipboard auto-clear (code exists, not tested on phone)
- Background token wipe (code exists, not tested on phone)

## 4. The 5 remaining tasks (detailed)

### Task 1 â€” Profile completion backend

**Goal:** Build 13 endpoint groups for existing schema tables + missing schema additions + profile completion calculator.

**Schema already has these tables (need endpoints):**
- `UserSkill` (name, level, endorsedCount) â€” CRUD
- `UserEducation` (school, degree, fieldOfStudy, startDate, endDate, description) â€” CRUD
- `UserExperience` (jobTitle, companyName, location, country, startDate, endDate, currentlyWorking, description) â€” CRUD
- `UserHobby` (name) â€” CRUD
- `UserInterest` (name) â€” CRUD
- `UserTravel` (country, year) â€” CRUD
- `UserFormation` (name, type, year, issuer) â€” CRUD
- `UserMedical` (problem, note, allergies, treatment, blood, organDonor, weightKg, heightCm, emergencyContactName, emergencyContactPhone) â€” CRUD, encrypted at rest
- `UserContact` (country, city, address, lat, lng) â€” extend
- `UserLink` (type, url) â€” CRUD (already partial)

**Missing schema (add):**
- `timeOfWeek` (hours/week) â†’ add to UserProfile
- `dateOfBirth` â†’ add to UserContact
- `AssociatedName` (new table: userId, name) â†’ for "associated names"
- `Earnings` (new table: userId, hourlyRate, platformFee (10% computed), net (computed))
- `CallSmsPreferences` (new table: userId, callSound, smsSound, instantMessage bool, customRingtone, customSmsTone)
- `PrivacySettings` (new table: userId + 5+ boolean toggles)
- `NotificationPreferences` (new table: userId + 5+ boolean toggles)

**Endpoints to build:**
GET /profile/me (full profile, all sections)
GET /profile/completion (which sections/fields are filled)
GET /profile/skills (list)
POST /profile/skills (add)
PATCH /profile/skills/:id (update)
DELETE /profile/skills/:id (remove)
(and the same pattern for education, experience, hobbies, interests, travels, formations)
GET /profile/contact-extended (dob, associated names)
POST /profile/associated-names
DELETE /profile/associated-names/:id
GET /profile/medical (step-up required)
PUT /profile/medical (step-up required, encrypted)
GET /profile/earnings
PUT /profile/earnings
GET /profile/preferences/call-sms
PUT /profile/preferences/call-sms
GET /profile/preferences/privacy
PUT /profile/preferences/privacy
GET /profile/preferences/notifications
PUT /profile/preferences/notifications

text

**Estimated sessions:** 2

### Task 2 â€” Profile completion mobile UI

**Goal:** 5-tab profile layout with completion indicators.

**Layout:**
Profile tab
â”œâ”€â”€ Fiche (view) â€” General / Contact / Medical / Call & SMS / Settings
â”‚ â”œâ”€â”€ General tab: photo, banner, name, workTitle, headline, bio, category,
â”‚ â”‚ formation list, experiences list, education list, hobbies,
â”‚ â”‚ interests, travels, languages, timeOfWeek, availabilityStatus,
â”‚ â”‚ rating (read-only), qrCode, followers/following, visitorCount
â”‚ â”œâ”€â”€ Contact tab: phone primary/secondary, email, LinkedIn, website,
â”‚ â”‚ other URLs, address, dob, associatedNames, languages
â”‚ â”œâ”€â”€ Medical tab (admin-only): conditions, allergies, treatment,
â”‚ â”‚ bloodType, donorOrgans, weight, height, emergency contact
â”‚ â”œâ”€â”€ Call/SMS tab: callSound, smsSound, instantMessage toggle,
â”‚ â”‚ customRingtone, customSmsTone
â”‚ â””â”€â”€ Settings tab: privacy, notifications, 2FA, sessions, change pw,
â”‚ language, theme, logout, delete account
â””â”€â”€ Completion widget (dashboard style) â€” shows % complete + per-section status

text

**Completion indicator:** For each field, show a green check if filled, orange "Add" if empty. On tap â†’ go to that field's editor.

**Estimated sessions:** 2

### Task 3 â€” Mobile DPoP (real implementation)

**Goal:** Replace the mobile stub with a real DPoP client using Android Keystore.

**What's needed:**
- Flutter package: `cryptography` for ECDSA P-256 keygen
- Store private key in Android Keystore via `flutter_secure_storage` (or `flutter_keychain`)
- Sign every request with a DPoP proof (same logic as web)
- Server already accepts â€” just flip `DPOP_ENFORCED=true` after this works

**Estimated sessions:** 1

### Task 4 â€” Mobile passkeys (native Android Credential Manager)

**Goal:** Use the `passkeys` Flutter package to trigger native Android biometric prompt.

**What's needed:**
- Package: `passkeys` (community, wraps Android Credential Manager + iOS ASAuthorization)
- Replace the coming-soon sheet with the native call
- Web version already works â€” only the mobile flow needs the new package

**Estimated sessions:** 1â€“2

### Task 5 â€” S5 Hardware attestation (Play Integrity)

**Goal:** Prove the app is unmodified on a genuine Android device.

**Blockers:**
- Needs **Google Play Console account ($25 one-time)**
- Needs the app **published to Internal Testing track**
- Play Integrity **does not work on emulators** â€” requires a real Android phone

**Can do without $25:** Write the server-side verification code (verify signed token against Google JWKS). Mock the client side. When $25 is paid + real phone available, enable.

**Estimated sessions:** 1 (server-side only now)

### Bonus â€” S6 Behavioral biometrics

Rules-based on-device detection (no ML). Runs locally. Sends only "anomaly: yes/no" to server. ~2 sessions when users are plentiful.

## 5. Full field list for profile (from user, not to lose)

**Stage 2 onboarding sub-screens:**
- **Role selection:** role (8 options, multi-select)
- **Reasons/goals:** multi-select + custom "other"
- **Career upload:** resume PDF (or fill manually / AI fill)
- **Work category:** category, specialty, institution, location URL, contact phone, contact email, website
- **Skills:** â‰¥1 skill (repeating)
- **Experience:** jobTitle, company, location, country, startDate, endDate, isCurrent, description â€” â‰¥1 entry
- **Education:** school, degree, fieldOfStudy, startDate, endDate, description â€” â‰¥1 entry
- **Earnings:** hourlyRate (platform fee 10% + net auto-calculated)
- **Profile details:** 2 photos, name, lastName, email, username, dob, phone, location, headline, bio

**Stage 3 fiche tabs:**

**General tab (visible to all):** profilePhoto, backgroundPhoto, name, lastName, workTitle, bio, headline, category, formation, experiences, school, loisirs (hobbies), interests, voyage (travel), languages, timeOfWork, availabilityStatus, rating (auto), qrCode (auto), followers/following (auto), visitorCount (auto)

**Contact tab (visible to all):** phone primary, phone secondary, email, LinkedIn URL, website URL, other URLs, address, dob, associatedNames, languages

**Medical tab (admin only):** medicalConditions, allergies + reactions, treatment, bloodType, donorOrgans, weight, height, emergencyContact (name + phone + relation)

**Call/SMS tab (visible to all):** callSound, smsSound, instantMessage, customRingtone, customSmsTone

**Settings tab (owner only):** privacyControls (5+ toggles), notificationPreferences (5+ toggles), 2FA, sessions, change password, language, theme, logout, delete account

## 6. Roadmap phases

| # | Phase | What | Sessions |
|---|---|---|---|
| 0â€“3 | Foundation + Auth + Profile basic | Done |
| **4** | Feed (posts, comments, reactions, follow) | 3 |
| 5 | Map (real-time friends, jobs, meteo) | 2â€“3 |
| 6 | News "24" (RSS, expand/collapse, bookmarks) | 1 |
| 7 | Search (unified, geo-aware, Meilisearch) | 2 |
| 8 | Phone + Msg + Contacts (local SIM UI, no in-app chat in v1) | 3â€“4 |
| 9 | Jobs (post + discover only, no hire flow) | 2 |
| 10 | Notes (E2E encrypted, server stores ciphertext) | 1 |
| 11 | Alarms (recurring, synced) | 1 |
| 12 | Notifications (in-app inbox + push via FCM) | 1 |
| 13 | Analytics (PostHog self-hosted, feature flags, A/B) | 1 |
| 14 | Admin panel (Next.js 14, RBAC, audit log, moderation) | 2â€“3 |
| 15 | Cross-cutting (GDPR export/erase, i18n polish, a11y) | 2 |
| 16 | Scale + deploy (Hetzner, Caddy, backups, k8s optional) | 2â€“3 |
| 17 | Ads platform (GDPR-safe, consent-gated, self-hosted) | 3â€“5 |

**After all phases: ~40 sessions to ship complete v1.**

## 7. Critical constraints (never violate)

1. **No paid services** except Hetzner (~â‚¬15/mo), Apple ($99/yr), Google Play ($25 once), Vonage SMS (~â‚¬0.005/OTP)
2. **No third-party auth** â€” all self-hosted on own server
3. **No external AI** â€” local models or on-device when needed
4. **3 tabs only** â€” Home, Phone, Profile
5. **Onboarding progressive** â€” never blocks app access
6. **All profile fields required** â€” no optional fields in profile
7. **Tunisia first** (+216)
8. **Arabic primary with RTL** + French + English
9. **Modular monolith** â€” Strangler-ready, no premature microservices
10. **OWASP MASVS L2** security minimum
11. **Visitor analytics = count only**
12. **Jobs = post + discover only** (no hire flow in v1)
13. **SMS = OTP only** (no SMS between users)
14. **Contacts = hybrid hash match** (no upload)
15. **Maps = MapLibre + OpenFreeMap** (no Google Maps)
16. **Real-time location** = Snap-Map style, visible to connections
17. **Every feature has tests before "done"**
18. **Update `docs/features/<name>.md` after every change**
19. **Commit format: `[P{N}-S{step}] Description`**

## 8. Environment setup

### Backend
```bash
cd telink_api
pnpm install
pnpm prisma:generate
pnpm start:dev                    # port 3000
.env keys that matter:

DATABASE_URL â€” Supabase session pooler with ?pgbouncer=true&connection_limit=1

REDIS_URL â€” Upstash rediss://...

DPOP_ENFORCED=false (during mobile testing â€” turn on for web)

STEPUP_ENFORCED=true

JWT_EXPIRES_IN=15m

WEBAUTHN_RP_ID=localhost, WEBAUTHN_ORIGIN=http://localhost:8080

Mobile (web)
bash
cd telink_app
flutter run -d web-server --web-port=8080
Mobile (Android phone)
bash
adb reverse tcp:3000 tcp:3000
flutter run -d <device-id> --dart-define=API_URL=http://localhost:3000
Or install the release APK from GitHub Actions:

bash
adb install -r "$env:USERPROFILE\Downloads\apk-extracted\app-arm64-v8a-release.apk"
CI workflow (flutter-build.yml)
Runs on push to telink_app/**

Java 17, Flutter stable

flutter pub get, analyze, test

flutter build apk --release --split-per-abi --dart-define=API_URL=http://localhost:3000

Uploads artifact telink-apks

Also uploads to Appetize (secret APPETIZE_TOKEN)

9. Known issues + workarounds
Issue	Fix
Mobile app can't reach local backend	adb reverse tcp:3000 tcp:3000 + cleartext config in AndroidManifest
flutter_secure_storage Keystore failure on Android release	Interceptor catches and continues; not yet root-caused
Mobile DPoP stub returns null	Set DPOP_ENFORCED=false while mobile testing
Appetize upload times out	Use --split-per-abi release APK (~20 MB), not debug (~70 MB)
Supabase pooler cold start (P1001)	?connect_timeout=30&pool_timeout=30 in DATABASE_URL
Old Flutter plugins break AGP 8+	Removed flutter_jailbreak_detection, flutter_windowmanager, no_screenshot; stubbed their Flutter usage
Android release blocks HTTP	usesCleartextTraffic="true" in AndroidManifest + INTERNET permission
Gradle/AGP/Kotlin version mismatch	Gradle 8.14.2, AGP 8.11.1, Kotlin 2.2.20 in android/settings.gradle.kts and gradle-wrapper.properties
nest-oidc-provider with ESM-only oidc-provider	Use @replit/oidc-provider (CJS fork)
10. Documentation location
docs/features/auth.md â€” the ONLY feature doc so far. Complete. Read this for auth.

MEMORY_BIOMETRICS.md at project root â€” future biometric features (hand palmprint, face liveness, vein mode, iris)

Create docs/features/<name>.md for every new feature

11. Recommended first action for the next session
Ask the user to pick one:

Profile completion backend (2 sessions) â€” biggest gap, most requested

Mobile DPoP (1 session) â€” unblocks full authentication on mobile

Mobile passkeys (1â€“2 sessions) â€” high user value

Phase 4 â€” Feed (3 sessions) â€” start visible product work

Cleanup: change password UI, delete account UI, 2FA placeholder (1 session) â€” small settings gaps found in phone testing

My recommendation: Profile completion backend. The user explicitly wants the full profile with every section from the docs. It's the largest outstanding item and unblocks a big chunk of the app.

12. How to work with this user
They want real, working code â€” not mocks, not placeholders

They want tests â€” every feature must pass flutter analyze + pnpm test + pnpm test:e2e before "done"

They want honest answers â€” if something can't be done, say so with a reason and an alternative

They want docs updated â€” after every change, update docs/features/<name>.md and the changelog

They test on a real Android phone â€” every mobile feature must be verified on the phone before claiming success

They will not use third-party services â€” no Auth0, no external AI, no cloud ML

They push back on overselling â€” if you say "bank-level" or "100% secure", they'll ask you to prove it

They push back on missing scope â€” if you skip fields or sections, they will notice and ask again

## 13. What's missing / just added

### Added in the last two sessions

- âœ… Active sessions page (`/profile/sessions`) with "Sign out of all other sessions" button
- âœ… Mobile passkey FAB (shows coming-soon sheet on mobile; full flow on web)
- âœ… Change password page (`/profile/change-password`) + backend `POST /auth/password/change`
- âœ… Delete account page (`/profile/delete-account`) + backend `DELETE /auth/account`
- âœ… Two-factor placeholder page (`/profile/2fa`) explaining passkeys vs TOTP
- âœ… Delete-account step-up enforcement (backend guard + mobile `requireStepUp`)
- âœ… Fix: `requireStepUp` no longer trusts stale Riverpod cache (`ref.invalidate(stepUpStatusProvider)` before read)
### Still missing

| Item | Where | Effort |
|---|---|---|
| Profile completion backend | Backend | 2 sessions |
| Profile completion mobile UI (5 sub-tabs + completion widget) | Mobile | 2 sessions |
| Mobile DPoP (real, not stub) | Mobile | 1 session |
| Mobile passkeys (native Android Credential Manager) | Mobile | 1â€“2 sessions |
| S5 Hardware attestation (server-side only, mock client) | Backend | 1 session |
| OIDC token migration | Backend | 3â€“5 sessions |
| Phase 4 â€” Feed | Both | 3 sessions |
| Phases 5â€“17 | Both | 25+ sessions |

### Verified on the phone (last test)

| Feature | Works |
|---|---|
| Login with password | âœ… |
| Login persists after closing app | âœ… |
| Profile tab loads | âœ… (after `DPOP_ENFORCED=false`) |
| Profile edit saves | âœ… |
| Active sessions list shows | âœ… |
| Recovery codes generate + verify | âœ… |
| Step-up verification | âœ… |
| Login activity log | âœ… |
| Logout confirmation | âœ… |
Change password	âœ…
Delete account (step-up + confirm + API)	âœ…
Delete account (cancel step-up = no-op)	âœ…
Delete account (wrong answers = rejected)	âœ…
Delete account (already-elevated = skip dialog)	âœ…
2FA placeholder page	âœ…

### Not yet verified on phone
- Passkey native flow (still coming-soon sheet)
- Mobile DPoP (uses stub, server has enforcement off)

- Passkey native flow (still coming-soon sheet)
- Mobile DPoP (uses stub, server has enforcement off)
14. TL;DR for a new AI
Telink is 4 phases in. Auth + basic Profile work. 13 more phases remain.

Backend: 64/64 e2e tests pass. Everything is stable.

Mobile: works on real Android phone via adb reverse.

Profile completion is the next big task â€” 13 endpoint groups, missing schema, 5-tab UI, completion indicator. All fields from Â§5 must be present.

Do not use third-party services, do not mock, write tests, update docs, commit with the format.

Read docs/features/auth.md for the full auth architecture.

Every decision has a reason â€” the docs explain them. If something seems missing, it's probably in a doc.

Go.
```


