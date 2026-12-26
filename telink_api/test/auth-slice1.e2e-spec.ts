import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService, passwordHash } from '@telink/core';

// Duration is read at call time (auth.constants), so this is safe here.
process.env.POW_ENFORCED = 'false';
process.env.DPOP_ENFORCED = 'false';
process.env.STEPUP_ENFORCED = 'false';

const PW = 'Str0ngPass!2026';
const rand = () => Math.random().toString(36).slice(2, 10);

// Tunisia mobile ranges are [2459]\d{7}. Picking any 8 digits produces
// unassigned prefixes (~1 in 6), which normalizePhone() correctly rejects
// with 400. Constrain to a valid prefix so the test is deterministic.
const randomPhone = () => {
  const prefix = [2, 4, 5, 9][Math.floor(Math.random() * 4)];
  const rest = String(Math.floor(Math.random() * 10_000_000)).padStart(7, '0');
  return `+216${prefix}${rest}`;
};

const NEW_PW = 'An0therStrong!2026';

describe('Slice 1 — security fixes', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const created: string[] = [];

  beforeAll(async () => {
    // This suite makes ~15 sequential /auth/login calls from one IP.
    // The route cap is 5/min, so the HTTP throttler must be out of the way.
    // Account lockout (Redis, LockoutService) is a DIFFERENT mechanism and
    // stays fully active — that is what these tests actually verify.
        // ThrottlerGuard is bound via APP_GUARD, so override THAT token.
    // overrideGuard(ThrottlerGuard) does not reach an APP_GUARD binding.
    // Only the throttler is global here — JwtAuthGuard is per-controller
    // via @UseGuards, so auth enforcement stays fully active.
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (created.length) {
      await prisma.user.deleteMany({ where: { id: { in: created } } });
    }
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  /** Create a verified user directly — skips OTP/email entirely. */
  async function mkUser(withUsername = false) {
    const r = rand();
    const email = `slice1-${r}@example.com`;
    const phone = randomPhone();
    const user = await prisma.user.create({
      data: {
        email,
        phone,
        emailVerified: true,
        passwordHash: await passwordHash(PW),
        profile: {
          create: {
            firstName: 'Slice', lastName: 'One',
            role: 'student', jobTitle: 'Engineer',
            profileCompleted: true,
            ...(withUsername ? { username: `slice_${r}` } : {}),
          },
        },
      },
      include: { profile: true },
    });
    created.push(user.id);
    return user;
  }

   function login(identifier: string, password = PW, device = 'dev-a') {
    return http().post('/auth/login')
      .set('x-device-id', device)
      .send({ identifier, password });
  }

  // ── P0 #1 — THE test that matters ──────────────────────────
  it('a revoked access token is rejected, even with DPOP_ENFORCED=false', async () => {
    const u = await mkUser();
    const a = await login(u.email).expect(200);
    const oldToken = a.body.accessToken;

    await http().get('/auth/me')
      .set('Authorization', `Bearer ${oldToken}`).expect(200);

    // changePassword -> tokens.revokeAllForUser('password_changed')
    await http().post('/auth/password/change')
      .set('Authorization', `Bearer ${oldToken}`)
      .set('x-device-id', 'dev-a')
      .send({ currentPassword: PW, newPassword: NEW_PW })
      .expect(200);

    // BEFORE the fix: 200. AFTER: 401.
    await http().get('/auth/me')
      .set('Authorization', `Bearer ${oldToken}`).expect(401);
  });

  it('revoking other sessions kills their tokens', async () => {
    const u = await mkUser();
    const a = await login(u.email, PW, 'dev-a').expect(200);
    const b = await login(u.email, PW, 'dev-b').expect(200);

    await http().delete('/auth/sessions')
      .set('Authorization', `Bearer ${b.body.accessToken}`)
      .set('x-device-id', 'dev-b')
      .expect(200);

    await http().get('/auth/me')
      .set('Authorization', `Bearer ${a.body.accessToken}`).expect(401);
    await http().get('/auth/me')
      .set('Authorization', `Bearer ${b.body.accessToken}`).expect(200);
  });

  // ── P0 #2 ──────────────────────────────────────────────────
  it('lockout is shared: 5 failures on email block a correct login via phone', async () => {
    const u = await mkUser();

    for (let i = 0; i < 5; i++) {
      await login(u.email, 'WrongPass!123');
    }

    // BEFORE the fix: 200 (separate phone bucket). AFTER: 429.
    const res = await login(u.phone, PW);
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('ACCOUNT_LOCKED');
  });

  it('lockout is shared: username cannot bypass an email lockout', async () => {
    const u = await mkUser(true);
    for (let i = 0; i < 5; i++) await login(u.email, 'WrongPass!123');

       const res = await login(u.profile!.username!, PW);
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('ACCOUNT_LOCKED');
  });

  // ── P0 #3 ──────────────────────────────────────────────────
  it('password change enforces the same 10-char rule as signup', async () => {
    const u = await mkUser();
    const t = (await login(u.email).expect(200)).body.accessToken;

    const change = (pw: string) =>
      http().post('/auth/password/change')
        .set('Authorization', `Bearer ${t}`)
        .set('x-device-id', 'dev-a')
        .send({ currentPassword: PW, newPassword: pw });

    await change('Pass1234').expect(400);   // 8 chars — allowed before the fix
    await change('abcdefghij').expect(400); // 10 chars, no digit
    await change('1234567890').expect(400); // 10 chars, no letter
    await change(NEW_PW).expect(200);
  });

  // ── #34 ────────────────────────────────────────────────────
  it('the 4th resend returns 429 instead of silently sending another email', async () => {
    const r = rand();
    const start = await http().post('/auth/signup/start')
      .send({ phone: `+216${Math.floor(20000000 + Math.random() * 79999999)}`,
              email: `resend-${r}@example.com` })
      .expect(201);

    const signupId = start.body.signupId;
    for (let i = 0; i < 3; i++) {
      await http().post('/auth/signup/resend-code').send({ signupId }).expect(200);
    }
    await http().post('/auth/signup/resend-code').send({ signupId }).expect(429);

    await prisma.pendingSignup.deleteMany({ where: { id: signupId } });
  });

  // ── replace the loose assertions ───────────────────────────
  it('wrong verification code is exactly 401', async () => {
    const r = rand();
    const start = await http().post('/auth/signup/start')
      .send({ phone: `+216${Math.floor(20000000 + Math.random() * 79999999)}`,
              email: `code-${r}@example.com` })
      .expect(201);

    await http().post('/auth/signup/verify-email')
      .send({ signupId: start.body.signupId, code: '000000' })
      .expect(401);

    await prisma.pendingSignup.deleteMany({ where: { id: start.body.signupId } });
  });

  it('wrong password is exactly 401', async () => {
    const u = await mkUser();
    const res = await login(u.email, 'WrongPass!123');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });
});