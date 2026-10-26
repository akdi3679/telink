import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(300000);
const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const R = rand();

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
      firstName: 'M',
      lastName: 'V',
      role: 'student',
      jobTitle: 'Dev',
    })
    .expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Medical visibility (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: { token: string; userId: string };
  let stranger: { token: string; userId: string };

  const PHONE_A = '+21691' + R;
  const EMAIL_A = `owner-${R}@example.com`;
  const PHONE_B = '+21692' + R;
  const EMAIL_B = `viewer-${R}@example.com`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.STEPUP_ENFORCED = 'false';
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

    owner = await signup(app, prisma, PHONE_A, EMAIL_A, '111111');
    stranger = await signup(app, prisma, PHONE_B, EMAIL_B, '222222');
  });

  afterAll(async () => {
    try {
      for (const email of [EMAIL_A, EMAIL_B]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.userMedical.deleteMany({ where: { userId: u.id } });
          await prisma.session.deleteMany({ where: { userId: u.id } });
          await prisma.profile.deleteMany({ where: { userId: u.id } });
          await prisma.user.delete({ where: { id: u.id } });
        }
      }
      await prisma.pendingSignup.deleteMany({
        where: { email: { in: [EMAIL_A, EMAIL_B] } },
      });
    } catch {
      /* ignore */
    }
    if (app) await app.close();
  });

  it('owner sets medical values -> stranger sees only bloodType (default public)', async () => {
    await request(app.getHttpServer())
      .put('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ blood: 'O+', allergies: 'peanuts', weight: '70' })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${stranger.token}`)
      .expect(200);
    expect(res.body.profile.medical).toBeDefined();
    expect(res.body.profile.medical.bloodType).toBe('O+');
    expect(res.body.profile.medical.allergies).toBeUndefined();
    expect(res.body.profile.medical.weight).toBeUndefined();
  });

  it('owner makes allergies public -> stranger sees it', async () => {
    await request(app.getHttpServer())
      .put('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: { allergies: 'public' } })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${stranger.token}`)
      .expect(200);
    expect(res.body.profile.medical.allergies).toBe('peanuts');
    expect(res.body.profile.medical.bloodType).toBe('O+');
  });

  it('owner makes blood private -> stranger no longer sees bloodType', async () => {
    await request(app.getHttpServer())
      .put('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: { blood: 'private' } })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${stranger.token}`)
      .expect(200);
    expect(res.body.profile.medical.bloodType).toBeUndefined();
    expect(res.body.profile.medical.allergies).toBe('peanuts');
  });

  it('owner sets everything private -> profile.medical omitted', async () => {
    await request(app.getHttpServer())
      .put('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: { allergies: 'private', blood: 'private' } })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get(`/users/${owner.userId}`)
      .set('Authorization', `Bearer ${stranger.token}`)
      .expect(200);
    expect(res.body.profile.medical).toBeUndefined();
  });

  it('GET /profile/medical returns visibility object with defaults', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect(res.body.visibility).toBeDefined();
    expect(typeof res.body.visibility.blood).toBe('string');
    expect(['public', 'private']).toContain(res.body.visibility.blood);
    expect(res.body.visibility.organDonor).toBe('private');
  });

  it('rejects invalid visibility value', () =>
    request(app.getHttpServer())
      .put('/profile/medical')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: { blood: 'everyone' } })
      .expect(400));
});