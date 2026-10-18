import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

// First-file-in-run can pay a cold Supabase pooler wake-up. Give beforeAll
// plenty of room.
jest.setTimeout(300000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');

async function signup(
  app: INestApplication,
  prisma: PrismaService,
  phone: string,
  email: string,
  code: string,
) {
  const start = await request(app.getHttpServer())
    .post('/auth/signup/start')
    .send({ phone, email })
    .expect(201);

  const secret = process.env.JWT_SECRET ?? 'dev-only-change-me-in-production';
  const codeHash = createHmac('sha256', secret)
    .update(`${email.toLowerCase()}:${code}`)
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
      password: 'TestP@ssw0rd2025',
      firstName: 'P',
      lastName: 'T',
      role: 'student',
      jobTitle: 'Dev',
    })
    .expect(201);

  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Users privacy (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: { token: string; userId: string };
  let viewer: { token: string; userId: string };

  const R = rand();
  const PHONE_A = '+21696' + R;
  const EMAIL_A = `owner-${R}@example.com`;
  const PHONE_B = '+21697' + R;
  const EMAIL_B = `viewer-${R}@example.com`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const t0 = Date.now();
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
    // eslint-disable-next-line no-console
    console.log(`[users-privacy] bootstrap: ${Date.now() - t0}ms`);

    const t1 = Date.now();
    // Parallel signups — halves the round-trip count under a cold pool.
    [owner, viewer] = await Promise.all([
      signup(app, prisma, PHONE_A, EMAIL_A, '111111'),
      signup(app, prisma, PHONE_B, EMAIL_B, '222222'),
    ]);
    // eslint-disable-next-line no-console
    console.log(`[users-privacy] signups: ${Date.now() - t1}ms`);
  }, 280000);

  afterAll(async () => {
    try {
      for (const email of [EMAIL_A, EMAIL_B]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.userPrivacyPrefs.deleteMany({ where: { userId: u.id } });
          await prisma.session.deleteMany({ where: { userId: u.id } });
          await prisma.profile.deleteMany({ where: { userId: u.id } });
          await prisma.user.delete({ where: { id: u.id } });
        }
      }
      await prisma.pendingSignup.deleteMany({
        where: { email: { in: [EMAIL_A, EMAIL_B] } },
      });
    } catch { /* ignore */ }
    if (app) await app.close();
  }, 60000);

  it('no prefs row -> stranger sees phone + email', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.user.phone).toBe(PHONE_A);
    expect(res.body.user.email).toBe(EMAIL_A);
  });

  it('owner always sees own phone + email regardless of prefs', async () => {
    await request(app.getHttpServer())
      .put('/profile/preferences/privacy')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ showPhone: false, showEmail: false, showLocation: false })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect(res.body.user.phone).toBe(PHONE_A);
    expect(res.body.user.email).toBe(EMAIL_A);
  });

  it('showPhone=false -> stranger does not get phone', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.user.phone).toBeUndefined();
  });

  it('showEmail=false -> stranger does not get email', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.user.email).toBeUndefined();
  });

  it('showLocation=false -> stranger gets null city/country/address/lat/lng', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.profile.city).toBeNull();
    expect(res.body.profile.country).toBeNull();
    expect(res.body.profile.address).toBeNull();
    expect(res.body.profile.lat).toBeNull();
    expect(res.body.profile.lng).toBeNull();
  });

  it('stranger still gets non-private fields (firstName, lastName)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.profile.firstName).toBe('P');
    expect(res.body.profile.lastName).toBe('T');
  });

  it('owner re-enables phone -> stranger sees it again', async () => {
    await request(app.getHttpServer())
      .put('/profile/preferences/privacy')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ showPhone: true })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .expect(200);
    expect(res.body.user.phone).toBe(PHONE_A);
  });
});