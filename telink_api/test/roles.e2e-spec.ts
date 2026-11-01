import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(600000);
const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const R = rand();

async function signup(
  app: INestApplication,
  prisma: PrismaService,
  phone: string,
  email: string,
  code: string,
  role: string,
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
      firstName: 'R',
      lastName: 'T',
      role,
      jobTitle: 'Engineer',
    })
    .expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Roles (e2e) — single-role, category-locked', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let alice: { token: string; userId: string };
  let bob: { token: string; userId: string };

  const PHONE_A = '+21681' + R;
  const EMAIL_A = `rp-${R}@example.com`;
  const PHONE_B = '+21682' + R;
  const EMAIL_B = `re-${R}@example.com`;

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
    alice = await signup(app, prisma, PHONE_A, EMAIL_A, '111111', 'student');
    bob = await signup(app, prisma, PHONE_B, EMAIL_B, '222222', 'organization');
  });

  afterAll(async () => {
    try {
      for (const email of [EMAIL_A, EMAIL_B]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.userRole.deleteMany({ where: { userId: u.id } });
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

  it('personal user: GET only personal roles, single current', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/roles')
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(res.body.catalog.length).toBe(6);
    expect(res.body.catalog.every((c: any) => c.category === 'personal')).toBe(true);
    expect(res.body.current).toBe('student');
    expect(res.body.category).toBe('personal');
    expect(res.body.locked).toBe(false);
  });

  it('entity user: GET only entity roles, locked=true', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/roles')
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);
    expect(res.body.catalog.length).toBe(3);
    expect(res.body.catalog.every((c: any) => c.category === 'entity')).toBe(true);
    expect(res.body.current).toBe('organization');
    expect(res.body.category).toBe('entity');
    expect(res.body.locked).toBe(true);
  });

  it('personal user can change to another personal role', async () => {
    const res = await request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ role: 'freelancer' })
      .expect(200);
    expect(res.body.current).toBe('freelancer');
    expect(res.body.category).toBe('personal');
  });

  it('personal user cannot switch to entity role -> 409', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ role: 'company' })
      .expect(409));

  it('entity user cannot change role at all -> 409', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ role: 'company' })
      .expect(409));

  it('invalid role -> 400', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ role: 'nonexistent' })
      .expect(400));

  it('empty role -> 400', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ role: '' })
      .expect(400));

  it('availabilityStatus saves without 500', () =>
    request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ availabilityStatus: 'Open to work' })
      .expect(200));
});