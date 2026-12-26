import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  PrismaService,
  EmailSender,
  EMAIL_SENDER,
    BizErr,
  BusinessException,
  TokenService,
    SecurityEventWriter,
  GeoService,
  RedisService,
  passwordHash as argonHash,
  passwordVerify as argonVerify,
} from '@telink/core';
import { createHmac, randomInt, randomUUID } from 'crypto';
import { LockoutService } from './lockout.service';
import { isDisposableEmail } from './security/disposable-emails';
import { parsePhoneNumber } from 'libphonenumber-js';
import { SignupChallengeService } from './signup-challenge.service';
import { isCommonPassword } from './security/common-passwords';
import {
  SIGNUP_CODE_TTL_MS,
  SIGNUP_TOKEN_TTL_S,
  SIGNUP_MAX_ATTEMPTS,
  SIGNUP_RATE_LIMIT_PER_EMAIL,
  SIGNUP_RATE_WINDOW_MS,
  IMPOSSIBLE_TRAVEL_KMH,
  IMPOSSIBLE_TRAVEL_MIN_KM,
} from './auth.constants';

interface SignupTokenPayload {
  sub: string;
  scope: 'signup';
  email: string;
  phone: string;
  deviceId?: string | null;
}

export interface DeviceMetadata {
  deviceId?: string | null;
  userAgent?: string | null;
  deviceModel?: string | null;
  osName?: string | null;
  osVersion?: string | null;
  appVersion?: string | null;
  deviceName?: string | null;
}

export interface LoginContext extends DeviceMetadata {
  ip?: string | null;
  geoCity?: string | null;
  geoCountry?: string | null;
  geoLat?: number | null;
  geoLng?: number | null;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly tokens: TokenService,
    private readonly events: SecurityEventWriter,
    private readonly lockout: LockoutService,
    private readonly pow: SignupChallengeService,
    private readonly geo: GeoService,
    private readonly redis: RedisService,
    @Inject(EMAIL_SENDER) private readonly email: EmailSender,
  ) {}

   private get hmacSecret(): string {
    const s = this.config.get<string>('JWT_SECRET');
    if (!s) throw new Error('JWT_SECRET must be configured');
    return s;
  }
  private hashCode(scope: string, value: string): string {
    return createHmac('sha256', this.hmacSecret)
      .update(`${scope}:${value}`)
      .digest('hex');
  }

    private generateCode(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, '0');
  }

  /** E.164 or null. Tunisia-first per product constraints. */
  private normalizePhone(raw: string): string | null {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) return null;
    try {
      const parsed = trimmed.startsWith('+')
        ? parsePhoneNumber(trimmed)
        : parsePhoneNumber(trimmed, 'TN');
      return parsed?.isValid() ? parsed.number : null;
    } catch {
      // Not a parseable phone number (e.g. a username) — caller decides.
      return null;
    }
  }

  /** One password rule for signup AND change. */
  private assertPasswordStrong(password: string): void {
    if (typeof password !== 'string' || password.length < 10) {
      throw BizErr.BadRequest('Password must be at least 10 characters');
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw BizErr.BadRequest('Password must contain a letter and a number');
    }
    if (isCommonPassword(password)) {
      throw BizErr.BadRequest(
        'This password is too common. Choose a stronger one.',
      );
    }
  }
  private async sendOtpEmail(
    to: string,
    code: string,
    subject: string,
  ): Promise<void> {
    await this.email.send(
      to,
      subject,
      `Hi,\n\nYour Telink verification code is: ${code}\n\n` +
        `This code expires in 10 minutes.\n\n` +
        `If you did not request this, you can ignore this email.\n\n- Telink`,
    );
  }

  // ── Signup: start ─────────────────────────────────────────
  async signupStart(
    phone: string,
    email: string,
    challengeId?: string,
    solution?: string,
    ctx: LoginContext = {},
  ) {
       const normalizedPhone = this.normalizePhone(phone);
    if (!normalizedPhone) {
      throw BizErr.BadRequest('Invalid phone number');
    }
    const normalizedEmail = email.trim().toLowerCase();
    const ip = ctx.ip ?? null;

    // 0. Proof-of-work
    const powEnforced = process.env.POW_ENFORCED === 'true';
    if (powEnforced) {
      if (!challengeId || !solution) {
        throw BizErr.BadRequest(
          'Proof-of-work challenge required. Fetch /auth/signup/challenge first.',
        );
      }
      const v = await this.pow.verify(challengeId, solution);
      if (!v.ok) {
        await this.events.write({
          userId: null,
          action: 'auth.signup.pow_failed',
          ip,
          details: { reason: v.reason },
        });
        throw BizErr.BadRequest(`Proof-of-work failed: ${v.reason}`);
      }
    }

    // 1. Disposable email
    if (isDisposableEmail(normalizedEmail)) {
      throw BizErr.BadRequest(
        'Disposable email addresses are not allowed. Use a permanent email.',
      );
    }

    // 2. Per-email rate limit
    const recentEmail = await this.prisma.pendingSignup.count({
      where: {
        email: normalizedEmail,
        createdAt: { gt: new Date(Date.now() - SIGNUP_RATE_WINDOW_MS) },
      },
    });
    if (recentEmail >= SIGNUP_RATE_LIMIT_PER_EMAIL) {
      throw BizErr.TooManyRequests('Too many signup attempts. Try again later.');
    }

    // 3. Per-phone rate limit
    const recentPhone = await this.prisma.pendingSignup.count({
      where: {
        phone: normalizedPhone,
        createdAt: { gt: new Date(Date.now() - SIGNUP_RATE_WINDOW_MS) },
      },
    });
    if (recentPhone >= SIGNUP_RATE_LIMIT_PER_EMAIL) {
      throw BizErr.TooManyRequests(
        'Too many signup attempts for this phone. Try again later.',
      );
    }

    // 4. Per-IP rate limit (Redis, fail open)
    if (ip) {
      try {
        const ipKey = `signup:ip:${ip}`;
        const ipCount = await this.redis.client.incr(ipKey);
        if (ipCount === 1) {
          await this.redis.client.expire(ipKey, 900);
        }
        if (ipCount > 10) {
          await this.events.write({
            userId: null,
            action: 'auth.signup.ip_rate_limited',
            ip,
            details: { count: ipCount },
          });
          throw BizErr.TooManyRequests(
            'Too many signup attempts from this IP. Try again later.',
          );
        }
      } catch (e) {
        if (e instanceof Error && (e as { code?: string }).code !== undefined) {
          throw e;
        }
        this.logger.warn(
          `signup IP rate limit failed: ${(e as Error).message}`,
        );
      }
    }

    // 5. Enumeration defense
    const [phoneTaken, emailTaken] = await Promise.all([
      this.prisma.user.findUnique({ where: { phone: normalizedPhone } }),
      this.prisma.user.findUnique({ where: { email: normalizedEmail } }),
    ]);
    if (phoneTaken || emailTaken) {
      this.logger.warn(
        `signupStart: account exists — returning fake signupId`,
      );
      return { signupId: randomUUID(), reuse: false, alreadyVerified: false };
    }

    // 6. Country consistency (audit only)
    try {
      const geo = this.geo.lookup(ip);
      const phoneParsed = parsePhoneNumber(normalizedPhone);
      const phoneCountry = phoneParsed?.country ?? null;
      if (geo.countryCode && phoneCountry && geo.countryCode !== phoneCountry) {
        await this.events.write({
          userId: null,
          action: 'auth.signup.country_mismatch',
          ip,
          details: {
            phoneCountry,
            ipCountry: geo.countryCode,
            ipCity: geo.city,
          },
        });
      }
    } catch (e) {
      this.logger.warn(
        `signup country check failed: ${(e as Error).message}`,
      );
    }

    // 7. Reuse-on-restart
    const existing = await this.prisma.pendingSignup.findFirst({
      where: {
        OR: [{ phone: normalizedPhone }, { email: normalizedEmail }],
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      if (existing.verifiedAt) {
        return {
          signupId: existing.id,
          reuse: true,
          alreadyVerified: true,
        };
      }

      const code = this.generateCode();
      const codeHash = this.hashCode(existing.email, code);
      const newDeviceId = this.normalizeDeviceId(ctx.deviceId);

      await this.prisma.pendingSignup.update({
        where: { id: existing.id },
        data: {
          codeHash,
          expiresAt: new Date(Date.now() + SIGNUP_CODE_TTL_MS),
          attempts: 0,
          deviceId: newDeviceId,
          ipAtStart: ip,
          userAgentAtStart: ctx.userAgent ?? null,
          deviceModel: this.normalizeMeta(ctx.deviceModel),
          osName: this.normalizeMeta(ctx.osName),
          osVersion: this.normalizeMeta(ctx.osVersion),
          appVersion: this.normalizeMeta(ctx.appVersion),
          deviceName: this.normalizeMeta(ctx.deviceName),
        },
      });

      if (existing.deviceId && existing.deviceId !== newDeviceId) {
        await this.events.write({
          userId: null,
          action: 'auth.signup.device_changed_on_restart',
          ip,
          details: {
            previousDevice: existing.deviceId.slice(0, 8),
            newDevice: newDeviceId?.slice(0, 8) ?? null,
          },
        });
      }

      await this.sendOtpEmail(
        existing.email,
        code,
        'Your new Telink verification code',
      );

      return {
        signupId: existing.id,
        reuse: true,
        alreadyVerified: false,
      };
    }

    // 8. Genuine new signup
    const code = this.generateCode();
    const codeHash = this.hashCode(normalizedEmail, code);

    const pending = await this.prisma.pendingSignup.create({
      data: {
        phone: normalizedPhone,
        email: normalizedEmail,
        codeHash,
        expiresAt: new Date(Date.now() + SIGNUP_CODE_TTL_MS),
        deviceId: this.normalizeDeviceId(ctx.deviceId),
        ipAtStart: ip,
        userAgentAtStart: ctx.userAgent ?? null,
        deviceModel: this.normalizeMeta(ctx.deviceModel),
        osName: this.normalizeMeta(ctx.osName),
        osVersion: this.normalizeMeta(ctx.osVersion),
        appVersion: this.normalizeMeta(ctx.appVersion),
        deviceName: this.normalizeMeta(ctx.deviceName),
      },
    });

    await this.sendOtpEmail(
      normalizedEmail,
      code,
      'Your Telink verification code',
    );

    return {
      signupId: pending.id,
      reuse: false,
      alreadyVerified: false,
    };
  }

  // ── Signup: verify-code (NEW) ─────────────────────────────
  async signupVerifyCode(
    signupId: string,
    code: string,
    ctx: LoginContext = {},
  ) {
    const pending = await this.prisma.pendingSignup.findUnique({
      where: { id: signupId },
    });
    if (!pending) throw BizErr.NotFound('Signup');

    const headerDeviceId = this.normalizeDeviceId(ctx.deviceId);

    if (pending.verifiedAt) {
      const signupToken = await this.jwt.signAsync(
        {
          sub: pending.id,
          scope: 'signup',
          email: pending.email,
          phone: pending.phone,
          deviceId: pending.deviceId,
        } satisfies SignupTokenPayload,
        { expiresIn: SIGNUP_TOKEN_TTL_S },
      );
      return { signupToken };
    }

    if (pending.expiresAt < new Date()) {
      throw BizErr.BadRequest('Code expired');
    }
    if (pending.attempts >= SIGNUP_MAX_ATTEMPTS) {
      throw BizErr.TooManyRequests('Too many attempts');
    }

    if (pending.deviceId && pending.deviceId !== headerDeviceId) {
      await this.prisma.pendingSignup.delete({ where: { id: pending.id } });
      await this.events.write({
        userId: null,
        action: 'auth.signup.device_mismatch_verify',
        ip: ctx.ip ?? null,
        details: {
          expected: pending.deviceId.slice(0, 8),
          got: headerDeviceId?.slice(0, 8) ?? null,
        },
      });
      throw BizErr.Forbidden(
        'Signup must be verified on the same device it was started on',
      );
    }

    const actual = this.hashCode(pending.email, code);
    if (pending.codeHash !== actual) {
      await this.prisma.pendingSignup.update({
        where: { id: pending.id },
        data: { attempts: { increment: 1 } },
      });
      throw BizErr.Unauthorized('Invalid code');
    }

    await this.prisma.pendingSignup.update({
      where: { id: pending.id },
      data: { verifiedAt: new Date() },
    });

    const signupToken = await this.jwt.signAsync(
      {
        sub: pending.id,
        scope: 'signup',
        email: pending.email,
        phone: pending.phone,
        deviceId: pending.deviceId,
      } satisfies SignupTokenPayload,
      { expiresIn: SIGNUP_TOKEN_TTL_S },
    );

    return { signupToken };
  }

  // ── Signup: set-password (NEW) ────────────────────────────
  async signupSetPassword(
    signupToken: string,
    password: string,
    ctx: LoginContext = {},
  ) {
    let payload: SignupTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<SignupTokenPayload>(signupToken);
    } catch {
      throw BizErr.Unauthorized('Invalid or expired signup token');
    }
    if (payload.scope !== 'signup') {
      throw BizErr.Unauthorized('Invalid signup token');
    }

    const pending = await this.prisma.pendingSignup.findUnique({
      where: { id: payload.sub },
    });
    if (!pending || !pending.verifiedAt) {
      throw BizErr.BadRequest('Signup not verified');
    }

    const headerDeviceId = this.normalizeDeviceId(ctx.deviceId);
    if (payload.deviceId && payload.deviceId !== headerDeviceId) {
      await this.prisma.pendingSignup.delete({ where: { id: pending.id } });
      await this.events.write({
        userId: null,
        action: 'auth.signup.device_mismatch_set_password',
        ip: ctx.ip ?? null,
        details: {
          expected: payload.deviceId.slice(0, 8),
          got: headerDeviceId?.slice(0, 8) ?? null,
        },
      });
      throw BizErr.Forbidden(
        'Signup must be completed on the same device it was started on',
      );
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ phone: pending.phone }, { email: pending.email }] },
    });
    if (existing) throw BizErr.Conflict('Account already exists');

       this.assertPasswordStrong(password);

    const passwordHash = await argonHash(password);
    const user = await this.prisma.user.create({
      data: {
        phone: pending.phone,
        email: pending.email,
        emailVerified: true,
        phoneVerified: false,
        passwordHash,
        profile: {
          create: {
            firstName: '',
            lastName: '',
            role: '',
            jobTitle: '',
            profileCompleted: false,
          },
        },
      },
      include: { profile: true },
    });

    await this.prisma.pendingSignup.delete({ where: { id: pending.id } });

    const tokens = await this.issueTokens(
      user.id,
      user.phone,
      user.role,
      user.profile?.role || null,
      false,
      ctx,
    );

    return {
      ...tokens,
      user: this.publicUser(user),
      profile: user.profile,
      needsProfileCompletion: true,
    };
  }

  // ── Signup: resend-code (NEW) ─────────────────────────────
  async signupResendCode(signupId: string, ctx: LoginContext = {}) {
    const pending = await this.prisma.pendingSignup.findUnique({
      where: { id: signupId },
    });
    if (!pending) throw BizErr.NotFound('Signup');
    if (pending.verifiedAt) {
      throw BizErr.BadRequest('Signup already verified');
    }
    if (pending.expiresAt < new Date()) {
      throw BizErr.BadRequest('Signup expired — please start over');
    }

    const headerDeviceId = this.normalizeDeviceId(ctx.deviceId);
    if (pending.deviceId && pending.deviceId !== headerDeviceId) {
      await this.events.write({
        userId: null,
        action: 'auth.signup.device_mismatch_resend',
        ip: ctx.ip ?? null,
      });
      throw BizErr.Forbidden('Signup must be continued on the same device');
    }

    // Resend limit (3 per pending, fail open on Redis)
    let remaining = 3;
    try {
      const resendKey = `signup:resend:${pending.id}`;
      const count = await this.redis.client.incr(resendKey);
      if (count === 1) {
        await this.redis.client.expire(resendKey, 1800);
      }
      if (count > 3) {
        throw BizErr.TooManyRequests(
          'Too many code resends. Please start over later.',
        );
      }
      remaining = 3 - count;
      } catch (e) {
      // BusinessException exposes `.code`, not `.status`.
      if (e instanceof BusinessException) throw e;
      this.logger.warn(
        `resend rate limit failed: ${(e as Error).message}`,
      );
    }

    const code = this.generateCode();
    const codeHash = this.hashCode(pending.email, code);
    await this.prisma.pendingSignup.update({
      where: { id: pending.id },
      data: {
        codeHash,
        attempts: 0,
        expiresAt: new Date(Date.now() + SIGNUP_CODE_TTL_MS),
      },
    });

    await this.sendOtpEmail(
      pending.email,
      code,
      'Your new Telink verification code',
    );

    return { sent: true, remainingResends: remaining };
  }

  // ── Signup: legacy verify-email (kept for backward compat) ─
  async signupVerifyEmail(signupId: string, code: string) {
    const pending = await this.prisma.pendingSignup.findUnique({
      where: { id: signupId },
    });
    if (!pending) throw BizErr.NotFound('Signup');
    if (pending.verifiedAt) throw BizErr.BadRequest('Signup already verified');
    if (pending.expiresAt < new Date()) throw BizErr.BadRequest('Code expired');
    if (pending.attempts >= SIGNUP_MAX_ATTEMPTS) {
      throw BizErr.TooManyRequests('Too many attempts');
    }

    const actual = this.hashCode(pending.email, code);
    if (pending.codeHash !== actual) {
      await this.prisma.pendingSignup.update({
        where: { id: pending.id },
        data: { attempts: { increment: 1 } },
      });
      throw BizErr.Unauthorized('Invalid code');
    }

    await this.prisma.pendingSignup.update({
      where: { id: pending.id },
      data: { verifiedAt: new Date() },
    });

    const signupToken = await this.jwt.signAsync(
      {
        sub: pending.id,
        scope: 'signup',
        email: pending.email,
        phone: pending.phone,
        deviceId: pending.deviceId,
      } satisfies SignupTokenPayload,
      { expiresIn: SIGNUP_TOKEN_TTL_S },
    );

    return { signupToken };
  }

  // ── Signup: legacy complete (kept for backward compat) ────
  async signupComplete(input: {
    signupToken: string;
    password: string;
    firstName: string;
    lastName: string;
    role: string;
    jobTitle: string;
  }) {
    let payload: SignupTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<SignupTokenPayload>(
        input.signupToken,
      );
    } catch {
      throw BizErr.Unauthorized('Invalid or expired signup token');
    }
    if (payload.scope !== 'signup') {
      throw BizErr.Unauthorized('Invalid signup token');
    }

    const pending = await this.prisma.pendingSignup.findUnique({
      where: { id: payload.sub },
    });
    if (!pending || !pending.verifiedAt) {
      throw BizErr.BadRequest('Signup not verified');
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ phone: pending.phone }, { email: pending.email }] },
    });
    if (existing) throw BizErr.Conflict('Account already exists');

        this.assertPasswordStrong(input.password);

    const passwordHash = await argonHash(input.password);
    const MAX_ATTEMPTS = 5;
    const user = await (async () => {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const autoUsername = await this.generateUniqueUsername(
          input.firstName.trim(),
          input.lastName.trim(),
        );
        try {
          return await this.prisma.user.create({
            data: {
              phone: pending.phone,
              email: pending.email,
              emailVerified: true,
              passwordHash,
              profile: {
                create: {
                  firstName: input.firstName.trim(),
                  lastName: input.lastName.trim(),
                  role: input.role,
                  jobTitle: input.jobTitle.trim(),
                  username: autoUsername,
                  profileCompleted: true,
                  roles: {
                    create: [{ role: input.role }],
                  },
                },
              },
            },
            include: { profile: true },
          });
        } catch (e) {
          const code = (e as { code?: string })?.code;
          if (code === 'P2002' && attempt < MAX_ATTEMPTS - 1) {
            continue;
          }
          throw e;
        }
      }
      throw BizErr.Conflict(
        'Could not assign a unique username. Please try again.',
      );
    })();

    try {
      if (input.role === 'student') {
        await this.prisma.userEducation.create({
          data: { userId: user.id, school: '', isPrimary: true },
        });
      } else if (
        ['employee', 'freelancer', 'entrepreneur', 'investor'].includes(
          input.role,
        )
      ) {
        await this.prisma.userExperience.create({
          data: {
            userId: user.id,
            jobTitle: input.jobTitle.trim(),
            companyName: '',
            role: input.role,
            isPrimary: true,
          },
        });
      } else if (
        ['organization', 'company', 'government'].includes(input.role)
      ) {
        await this.prisma.userExperience.create({
          data: {
            userId: user.id,
            jobTitle: '',
            companyName: '',
            role: input.role,
            isPrimary: true,
          },
        });
      }
    } catch {
      // Non-fatal
    }

    await this.prisma.pendingSignup.delete({ where: { id: pending.id } });

    const tokens = await this.issueTokens(
      user.id,
      user.phone,
      user.role,
      user.profile?.role ?? null,
      true,
    );
    return {
      ...tokens,
      user: this.publicUser(user),
      profile: user.profile,
    };
  }

  // ── Login ─────────────────────────────────────────────────
  async login(identifier: string, password: string, ctx: LoginContext = {}) {
        const raw = identifier.trim();
    const isEmail = raw.includes('@');
    // Fast-path: only run the (throwing) phone parser when the string
    // looks like a phone. This also protects against future libphonenumber
    // regressions on odd inputs.
    const looksLikePhone = !isEmail && /^\+?[\d\s()-]{7,20}$/.test(raw);
    const e164 = looksLikePhone ? this.normalizePhone(raw) : null;
    const id = isEmail ? raw.toLowerCase() : (e164 ?? raw.toLowerCase());
    const identifierType: 'email' | 'phone' | 'username' = isEmail
      ? 'email'
      : e164
        ? 'phone'
        : 'username';

    const lockStatus = await this.lockout.isLocked(id);
    if (lockStatus.locked) {
      throw BizErr.Locked(
        lockStatus.retryAfterSec ??
          Number(process.env.LOCKOUT_DURATION_SEC ?? 15 * 60),
      );
    }

    let user = await this.prisma.user.findUnique({
      where: isEmail ? { email: id } : e164 ? { phone: e164 } : { phone: id },
      include: { profile: true },
    });

    if (!user && identifierType === 'username') {
      const profile = await this.prisma.profile.findFirst({
        where: { username: id },
        select: { userId: true },
      });
      if (profile) {
        user = await this.prisma.user.findUnique({
          where: { id: profile.userId },
          include: { profile: true },
        });
      }
    }

    // Second check against the resolved account: email, phone and
    // username must share one lockout budget.
    if (user) {
      const accountLock = await this.lockout.isLocked(id, user.id);
      if (accountLock.locked) {
        throw BizErr.Locked(
          accountLock.retryAfterSec ??
            Number(process.env.LOCKOUT_DURATION_SEC ?? 15 * 60),
        );
      }
    }
    const dummyHash =
      '$argon2id$v=19$m=19456,t=2,p=1$ZHVtbXlkdW1teWR1bW15$0000000000000000000000000000000000000000000';
    const ok = user
      ? await argonVerify(user.passwordHash, password).catch(() => false)
      : await argonVerify(dummyHash, password).catch(() => false);

    if (!user || !ok) {
      const failResult = await this.lockout.recordFailure(id, user?.id ?? null);
            await this.events.write({
        userId: user?.id ?? null,
        action: 'auth.login.failed',
        deviceId: ctx.deviceId ?? null,
        ip: ctx.ip ?? null,
        userAgent: ctx.userAgent ?? null,
        details: {
          identifierType,
                    reason: 'bad_credentials',
          attempts: failResult.attempts,
        },
      });
      if (failResult.locked) {
        throw BizErr.Locked(
          Number(process.env.LOCKOUT_DURATION_SEC ?? 15 * 60),
        );
      }
      throw BizErr.Unauthorized('Invalid credentials');
    }
    if (user.status !== 'active') {
      await this.events.write({
        userId: user.id,
        action: 'auth.login.failed',
        deviceId: ctx.deviceId ?? null,
        ip: ctx.ip ?? null,
        userAgent: ctx.userAgent ?? null,
        details: { reason: 'not_active' },
      });
      throw BizErr.Forbidden('Account is not active');
    }

    await this.lockout.recordSuccess(id, user.id);
    const geoLookup = this.geo.lookup(ctx.ip ?? null);
    ctx.geoCity = geoLookup.city;
    ctx.geoCountry = geoLookup.country;
    ctx.geoLat = geoLookup.lat;
    ctx.geoLng = geoLookup.lng;

    const deviceId = this.normalizeDeviceId(ctx.deviceId);
    let isNewDevice = false;
    let detectionMethod: 'device_id' | 'user_agent' | 'none' = 'none';
    if (deviceId) {
      const seen = await this.prisma.session.count({
        where: { userId: user.id, deviceId },
      });
      isNewDevice = seen === 0;
      detectionMethod = 'device_id';
    } else if (ctx.userAgent) {
      const seen = await this.prisma.session.count({
        where: { userId: user.id, userAgent: ctx.userAgent },
      });
      isNewDevice = seen === 0;
      detectionMethod = 'user_agent';
    }

    const tokens = await this.issueTokens(
      user.id,
      user.phone,
      user.role,
      user.profile?.role || null,
      user.profile?.profileCompleted ?? false,
      ctx,
    );

    await this.events.write({
      userId: user.id,
      sessionId: tokens.sessionId,
      action: 'auth.login.succeeded',
      deviceId: deviceId ?? null,
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
      geoCity: ctx.geoCity ?? null,
      geoCountry: ctx.geoCountry ?? null,
    });

    if (isNewDevice) {
      await this.events.write({
        userId: user.id,
        sessionId: tokens.sessionId,
        action: 'auth.login.new_device',
        deviceId: deviceId ?? null,
        ip: ctx.ip ?? null,
        userAgent: ctx.userAgent ?? null,
        details: { detectionMethod },
      });

      this.sendNewDeviceAlert(user, ctx).catch((e) => {
        this.logger.error(
          `login alert email failed for ${user.email}: ${(e as Error).message}`,
        );
      });
    }

    this.detectImpossibleTravel(user, tokens.sessionId, ctx).catch(
      (e: unknown) => {
        this.logger.error(
          `impossible-travel check failed for ${user.email}: ${(e as Error).message}`,
        );
      },
    );

    return {
      ...tokens,
      isNewDevice,
      user: this.publicUser(user),
      profile: user.profile,
    };
  }

  // ── Refresh ───────────────────────────────────────────────
  async refresh(
    rawToken: string,
    ctx: LoginContext = {},
  ) {
    const rotated = await this.tokens.rotate(rawToken, {
      deviceId: ctx.deviceId ?? null,
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
    });
    const user = await this.prisma.user.findUnique({
      where: { id: rotated.userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');

    const originalSession = await this.prisma.session.findUnique({
      where: { id: rotated.sessionId },
      select: { deviceId: true },
    });
    const originalDeviceId = originalSession?.deviceId ?? null;

    const accessToken = await this.jwt.signAsync(
      {
        sub: user.id,
        phone: user.phone,
        role: user.role,
        profileRole: user.profile?.role || null,
        profileCompleted: user.profile?.profileCompleted ?? false,
        scope: 'access',
        sessionId: rotated.sessionId,
        deviceId: originalDeviceId,
      },
      { expiresIn: '15m' },
    );

    return {
      accessToken,
      refreshToken: rotated.refreshToken,
      user: this.publicUser(user),
      profile: user.profile,
    };
  }

  // ── Session ───────────────────────────────────────────────
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw BizErr.NotFound('User');

    const ok = await argonVerify(user.passwordHash, currentPassword).catch(
      () => false,
    );
        if (!ok) throw BizErr.Unauthorized('Current password is incorrect');

    this.assertPasswordStrong(newPassword);

    const newHash = await argonHash(newPassword);
        await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    await this.tokens.revokeAllForUser(userId, 'password_changed');

    await this.events.write({
      userId,
      action: 'auth.password.changed',
    });

    return { ok: true };
  }

  async deleteAccount(userId: string) {
    await this.events.write({
      userId,
      action: 'auth.account.deleted',
    });
    await this.prisma.user.delete({ where: { id: userId } });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');
    return { user: this.publicUser(user), profile: user.profile };
  }

  async issueTokensForUser(userId: string, ctx: LoginContext = {}) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');
    if (user.status !== 'active') {
      throw BizErr.Forbidden('Account is not active');
    }

    const tokens = await this.issueTokens(
      user.id,
      user.phone,
      user.role,
      user.profile?.role || null,
      user.profile?.profileCompleted ?? false,
      ctx,
    );

    await this.events.write({
      userId: user.id,
      sessionId: tokens.sessionId,
      action: 'auth.login.succeeded',
      deviceId: ctx.deviceId ?? null,
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
      details: { method: 'passkey' },
    });

    return {
      ...tokens,
      user: this.publicUser(user),
      profile: user.profile,
    };
  }

  // ── Token issuance ────────────────────────────────────────
  async reissueAccessTokenForSession(userId: string, sessionId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw BizErr.NotFound('User');
    if (user.status !== 'active') {
      throw BizErr.Forbidden('Account is not active');
    }

    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
    });
    if (!session || session.revokedAt) {
      throw BizErr.Unauthorized('Session is invalid or revoked');
    }

    const accessToken = await this.jwt.signAsync(
      {
        sub: user.id,
        phone: user.phone,
        role: user.role,
        profileRole: user.profile?.role || null,
        profileCompleted: user.profile?.profileCompleted ?? false,
        scope: 'access',
        sessionId: session.id,
        deviceId: session.deviceId,
      },
      { expiresIn: '15m' },
    );

    return {
      accessToken,
      user: this.publicUser(user),
      profile: user.profile,
    };
  }

  private async issueTokens(
    userId: string,
    phone: string,
    role: string,
    profileRole: string | null,
    profileCompleted: boolean,
    ctx?: LoginContext,
  ) {
    const issued = await this.tokens.issueTokens({
      userId,
      deviceId: this.normalizeDeviceId(ctx?.deviceId),
      ip: ctx?.ip ?? null,
      userAgent: ctx?.userAgent ?? null,
      deviceModel: this.normalizeMeta(ctx?.deviceModel),
      osName: this.normalizeMeta(ctx?.osName),
      osVersion: this.normalizeMeta(ctx?.osVersion),
      appVersion: this.normalizeMeta(ctx?.appVersion),
      deviceName: this.normalizeMeta(ctx?.deviceName),
      geoCity: ctx?.geoCity ?? null,
      geoCountry: ctx?.geoCountry ?? null,
      geoLat: ctx?.geoLat ?? null,
      geoLng: ctx?.geoLng ?? null,
    });
    const accessToken = await this.jwt.signAsync(
      {
        sub: userId,
        phone,
        role,
        profileRole,
        profileCompleted,
        scope: 'access',
        sessionId: issued.sessionId,
        deviceId: this.normalizeDeviceId(ctx?.deviceId),
      },
      { expiresIn: '15m' },
    );
    return {
      accessToken,
      refreshToken: issued.refreshToken,
      sessionId: issued.sessionId,
    };
  }

  // ── Detection & alerts ────────────────────────────────────
  private async detectImpossibleTravel(
    user: { id: string; email: string | null; phone: string },
    currentSessionId: string,
    ctx: LoginContext,
  ): Promise<void> {
    const lat = ctx.geoLat;
    const lng = ctx.geoLng;
    if (lat == null || lng == null) return;

    const previous = await this.prisma.session.findFirst({
      where: {
        userId: user.id,
        id: { not: currentSessionId },
        revokedAt: null,
        geoLat: { not: null },
        geoLng: { not: null },
      },
           orderBy: { lastSeenAt: 'desc' },
      select: {
        id: true,
        geoLat: true,
        geoLng: true,
        geoCity: true,
        geoCountry: true,
        createdAt: true,
        lastSeenAt: true,
      },
    });
        if (!previous || previous.geoLat == null || previous.geoLng == null) return;

    const distanceKm = this.haversineKm(
      Number(previous.geoLat),
      Number(previous.geoLng),
      lat,
      lng,
    );
    if (distanceKm < IMPOSSIBLE_TRAVEL_MIN_KM) return;

    const elapsedMs = Date.now() - previous.lastSeenAt.getTime();
        const elapsedHours = Math.max(elapsedMs / (1000 * 60 * 60), 1 / 3600);
    const speedKmh = distanceKm / elapsedHours;

    if (speedKmh <= IMPOSSIBLE_TRAVEL_KMH) return;

    await this.events.write({
      userId: user.id,
      sessionId: currentSessionId,
      action: 'auth.login.impossible_travel',
      deviceId: ctx.deviceId ?? null,
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
      geoCity: ctx.geoCity ?? null,
      geoCountry: ctx.geoCountry ?? null,
      details: {
        previousCity: previous.geoCity,
        previousCountry: previous.geoCountry,
        previousAt: previous.createdAt.toISOString(),
        currentCity: ctx.geoCity ?? null,
        currentCountry: ctx.geoCountry ?? null,
        distanceKm: Math.round(distanceKm),
        elapsedSeconds: Math.round(elapsedMs / 1000),
        speedKmh: Math.round(speedKmh),
      },
    });

    this.logger.warn(
      `IMPOSSIBLE TRAVEL for ${user.id}: ` +
        `${previous.geoCity ?? '?'} -> ${ctx.geoCity ?? '?'} ` +
        `(${Math.round(distanceKm)} km in ${Math.round(elapsedMs / 1000)}s, ` +
        `${Math.round(speedKmh)} km/h)`,
    );

    this.sendImpossibleTravelAlert(user, previous, ctx, {
      distanceKm: Math.round(distanceKm),
      elapsedSeconds: Math.round(elapsedMs / 1000),
      speedKmh: Math.round(speedKmh),
    }).catch((e: unknown) => {
      this.logger.error(
        `impossible-travel alert failed for ${user.email}: ${(e as Error).message}`,
      );
    });
  }

  private haversineKm(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private async sendImpossibleTravelAlert(
    user: { id: string; email: string | null },
    previous: {
      geoCity: string | null;
      geoCountry: string | null;
      createdAt: Date;
    },
    ctx: LoginContext,
    metrics: {
      distanceKm: number;
      elapsedSeconds: number;
      speedKmh: number;
    },
  ): Promise<void> {
    const to = user.email;
    if (!to) return;

    const when =
      new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const prevPlace =
      [previous.geoCity, previous.geoCountry].filter(Boolean).join(', ') ||
      'Unknown';
    const currPlace =
      [ctx.geoCity, ctx.geoCountry].filter(Boolean).join(', ') || 'Unknown';

    const body =
      `Hi,\n\n` +
      `We detected a sign-in that appears to be physically impossible.\n\n` +
      `    Previous sign-in: ${prevPlace} at ${previous.createdAt.toISOString()}\n` +
      `    New sign-in:      ${currPlace} at ${when}\n` +
      `    Distance:         ${metrics.distanceKm} km\n` +
      `    Time elapsed:     ${metrics.elapsedSeconds} seconds\n` +
      `    Implied speed:    ${metrics.speedKmh} km/h\n\n` +
      `For reference, a commercial jet cruises around 900 km/h. Your account\n` +
      `shows a speed far above that.\n\n` +
      `If this was you (for example you are on a VPN, or you flew somewhere),\n` +
      `you can ignore this email.\n\n` +
      `If this was NOT you, someone may have your password:\n` +
      `  1. Change your password immediately\n` +
      `  2. Go to Profile -> Security -> Active sessions and revoke anything\n` +
      `     you do not recognize\n\n` +
      `- Telink Security`;

    await this.email.send(
      to,
      'Unusual sign-in activity on your Telink account',
      body,
    );
  }

  private async sendNewDeviceAlert(
    user: { id: string; email: string | null; phone: string },
    ctx: LoginContext,
  ): Promise<void> {
    const to = user.email;
    if (!to) return;

    const when =
      new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const device = this.formatDeviceDescription(ctx);
    const ip = ctx.ip ?? 'Unknown IP';
    const location =
      ctx.geoCity || ctx.geoCountry
        ? `${ctx.geoCity ?? ''} ${ctx.geoCountry ?? ''}`.trim()
        : 'Unknown location';

    const body =
      `Hi,\n\n` +
      `We noticed a new sign-in to your Telink account.\n\n` +
      `    Time:     ${when}\n` +
      `    Device:   ${device}\n` +
      `    IP:       ${ip}\n` +
      `    Location: ${location}\n\n` +
      `If this was you, you can safely ignore this email.\n\n` +
      `If this wasn't you, someone may have your password. Please:\n` +
      `  1. Sign in and change your password immediately\n` +
      `  2. Go to Profile -> Security -> Active sessions and revoke anything you don't recognize\n\n` +
      `- Telink Security`;

    await this.email.send(to, 'New sign-in to your Telink account', body);
  }

  private formatDeviceDescription(ctx: LoginContext): string {
    const parts: string[] = [];

    if (ctx.deviceModel) {
      parts.push(ctx.deviceModel);
    }

    if (ctx.osName) {
      const os = ctx.osVersion ? `${ctx.osName} ${ctx.osVersion}` : ctx.osName;
      parts.push(os);
    }

    if (ctx.appVersion) {
      parts.push(`Telink ${ctx.appVersion}`);
    }

    if (ctx.deviceName) {
      parts.push(`"${ctx.deviceName}"`);
    }

    if (parts.length === 0) {
      return ctx.userAgent ?? 'Unknown device';
    }

    return parts.join(' · ');
  }

  // ── Helpers ───────────────────────────────────────────────
  private slugifyName(first: string, last: string): string {
    const normalize = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '');
    const a = normalize(first);
    const b = normalize(last);
    const combined = [a, b].filter(Boolean).join('_');
    if (combined.length < 3) return '';
    return combined.slice(0, 30);
  }

   private async generateUniqueUsername(
    firstName: string,
    lastName: string,
  ): Promise<string> {
    const RESERVED = new Set([
      'admin',
      'support',
      'telink',
      'api',
      'help',
      'root',
      'system',
    ]);
    const random = () => 'user_' + Math.random().toString(36).slice(2, 8);

    let base = this.slugifyName(firstName, lastName);
    if (!base || RESERVED.has(base)) base = random();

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

  private normalizeDeviceId(
    raw: string | null | undefined,
  ): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (trimmed.length === 0) return null;
    if (trimmed.length > 128) return null;
    // eslint-disable-next-line no-control-regex
    if (/[\x00-\x1f\x7f]/.test(trimmed)) return null;
    return trimmed;
  }

  private normalizeMeta(
    raw: string | null | undefined,
    maxLen = 64,
  ): string | null {
    if (!raw) return null;
    let trimmed = raw.trim();
    if (trimmed.length === 0) return null;
    // Strip control chars
    // eslint-disable-next-line no-control-regex
    trimmed = trimmed.replace(/[\x00-\x1f\x7f]/g, '');
    if (trimmed.length === 0) return null;
    if (trimmed.length > maxLen) return trimmed.slice(0, maxLen);
    return trimmed;
  }

  private publicUser(u: {
    id: string;
    phone: string;
    email: string | null;
    emailVerified: boolean;
    phoneVerified?: boolean;
    role: string;
    status: string;
    createdAt: Date;
    profile?: { role: string; profileCompleted: boolean } | null;
  }) {
    return {
      id: u.id,
      phone: u.phone,
      email: u.email,
      emailVerified: u.emailVerified,
      phoneVerified: u.phoneVerified ?? false,
      role: u.role,
      profileRole: u.profile?.role || null,
      profileCompleted: u.profile?.profileCompleted ?? false,
      status: u.status,
      createdAt: u.createdAt,
    };
  }
}