import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService, RedisService } from '@telink/core';

const TEST_DEVICE = 'e2e-signup-device-001';
const TEST_PHONE = '+21699000801';
const TEST_EMAIL = 'signup-rebuild-801@test.local';
const TEST_PASSWORD = 'TestPass12345';

function makeCodeHash(email: string, code: string): string {
  const secret = process.env.JWT_SECRET ?? 'test-secret';
  return createHmac('sha256', secret)
    .update(`${email}:${code}`)
    .digest('hex');
}

describe('Signup rebuild (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let redis: RedisService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.NODE_ENV = 'test';
    process.env.POW_ENFORCED = 'false';
    process.env.DPOP_ENFORCED = 'false';
    process.env.STEPUP_ENFORCED = 'false';

    const mod = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    redis = app.get(RedisService);

    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  async function cleanup() {
    await prisma.user.deleteMany({
      where: { OR: [{ phone: TEST_PHONE }, { email: TEST_EMAIL }] },
    });
    await prisma.pendingSignup.deleteMany({
      where: { OR: [{ phone: TEST_PHONE }, { email: TEST_EMAIL }] },
    });
    // Flush signup rate-limit counters (persist in Redis across runs)
    try {
      const keys = await redis.client.keys('signup:*');
      if (keys.length > 0) await redis.client.del(...keys);
    } catch {
      // ignore — cleanup must never fail the suite
    }
  }

  beforeEach(async () => {
    await cleanup();
  });

  // ── 1 ─────────────────────────────────────────────────────
  it('POST /auth/signup/start → 201 with signupId + flags', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    expect(res.body).toHaveProperty('signupId');
    expect(res.body.signupId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(res.body.reuse).toBe(false);
    expect(res.body.alreadyVerified).toBe(false);
  });

  // ── 2 ─────────────────────────────────────────────────────
  it('POST /auth/signup/start reuse-on-restart returns same signupId', async () => {
    const first = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const second = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    expect(second.body.signupId).toBe(first.body.signupId);
    expect(second.body.reuse).toBe(true);
  });

  // ── 3 ─────────────────────────────────────────────────────
  it('POST /auth/signup/verify-code with correct code → signupToken', async () => {
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const signupId = start.body.signupId;
    const code = '424242';

    // Inject known codeHash directly
    await prisma.pendingSignup.update({
      where: { id: signupId },
      data: { codeHash: makeCodeHash(TEST_EMAIL, code) },
    });

    const res = await request(app.getHttpServer())
      .post('/auth/signup/verify-code')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupId, code })
      .expect(201);

    expect(res.body.signupToken).toBeDefined();
    expect(typeof res.body.signupToken).toBe('string');
  });

  // ── 4 ─────────────────────────────────────────────────────
  it('POST /auth/signup/verify-code with wrong code → 401', async () => {
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/auth/signup/verify-code')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupId: start.body.signupId, code: '000000' })
      .expect(401);

    expect(String(res.body.message ?? '')).toMatch(/invalid/i);
  });

  // ── 5 ─────────────────────────────────────────────────────
  it('POST /auth/signup/verify-code with device mismatch → 403 + pending deleted', async () => {
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const signupId = start.body.signupId;

    await request(app.getHttpServer())
      .post('/auth/signup/verify-code')
      .set('x-device-id', 'different-device-002')
      .send({ signupId, code: '123456' })
      .expect(403);

    const gone = await prisma.pendingSignup.findUnique({ where: { id: signupId } });
    expect(gone).toBeNull();
  });

  // ── 6 ─────────────────────────────────────────────────────
  it('POST /auth/signup/set-password → 201 with needsProfileCompletion:true', async () => {
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const signupId = start.body.signupId;
    const code = '555555';
    await prisma.pendingSignup.update({
      where: { id: signupId },
      data: { codeHash: makeCodeHash(TEST_EMAIL, code) },
    });

    const verify = await request(app.getHttpServer())
      .post('/auth/signup/verify-code')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupId, code })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/auth/signup/set-password')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupToken: verify.body.signupToken, password: TEST_PASSWORD })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.needsProfileCompletion).toBe(true);
    expect(res.body.user.profileCompleted).toBe(false);
  });

  // ── 7 ─────────────────────────────────────────────────────
  it('POST /auth/signup/set-password rejects common password', async () => {
    // Create a fresh pending signup (previous test consumed the user)
    await prisma.user.deleteMany({
      where: { OR: [{ phone: TEST_PHONE }, { email: TEST_EMAIL }] },
    });

    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const signupId = start.body.signupId;
    const code = '666666';
    await prisma.pendingSignup.update({
      where: { id: signupId },
      data: { codeHash: makeCodeHash(TEST_EMAIL, code) },
    });

    const verify = await request(app.getHttpServer())
      .post('/auth/signup/verify-code')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupId, code })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/signup/set-password')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupToken: verify.body.signupToken, password: 'password' })
      .expect(400);
  });

  // ── 8 ─────────────────────────────────────────────────────
  it('POST /auth/signup/resend-code works (returns remainingResends)', async () => {
    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .set('x-device-id', TEST_DEVICE)
      .send({ phone: TEST_PHONE, email: TEST_EMAIL })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/auth/signup/resend-code')
      .set('x-device-id', TEST_DEVICE)
      .send({ signupId: start.body.signupId })
      .expect(200);

    expect(res.body.sent).toBe(true);
    expect(res.body.remainingResends).toBeDefined();
    expect(typeof res.body.remainingResends).toBe('number');
  });
});