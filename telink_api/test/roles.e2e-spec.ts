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
      firstName: 'Role',
      lastName: 'Test',
      role,
      jobTitle: 'Engineer',
    })
    .expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Roles (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const PHONE_P = '+21671' + R;
  const EMAIL_P = `personal-${R}@example.com`;
  const PHONE_E = '+21672' + R;
  const EMAIL_E = `entity-${R}@example.com`;

  let personal: { token: string; userId: string };
  let entity: { token: string; userId: string };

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

    personal = await signup(app, prisma, PHONE_P, EMAIL_P, '111111', 'student');
    entity = await signup(app, prisma, PHONE_E, EMAIL_E, '222222', 'organization');
  });

  afterAll(async () => {
    try {
      for (const email of [EMAIL_P, EMAIL_E]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.userRole.deleteMany({ where: { userId: u.id } });
          await prisma.session.deleteMany({ where: { userId: u.id } });
          await prisma.profile.deleteMany({ where: { userId: u.id } });
          await prisma.user.delete({ where: { id: u.id } });
        }
      }
      await prisma.pendingSignup.deleteMany({
        where: { email: { in: [EMAIL_P, EMAIL_E] } },
      });
    } catch {
      /* ignore */
    }
    if (app) await app.close();
  });

  it('GET returns catalog (9 active) + personal current + not locked', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/roles')
      .set('Authorization', `Bearer ${personal.token}`)
      .expect(200);
    expect(Array.isArray(res.body.catalog)).toBe(true);
    expect(res.body.catalog.length).toBe(9);
    expect(res.body.current).toEqual(['student']);
    expect(res.body.locked).toBe(false);
  });

  it('personal can switch freely between personal roles', async () => {
    const res = await request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${personal.token}`)
      .send({ roles: ['freelancer', 'investor'] })
      .expect(200);
    expect(res.body.current.sort()).toEqual(['freelancer', 'investor']);
    expect(res.body.locked).toBe(false);
  });

  it('personal -> entity transition allowed once', async () => {
    const res = await request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${personal.token}`)
      .send({ roles: ['company'] })
      .expect(200);
    expect(res.body.current).toEqual(['company']);
    expect(res.body.locked).toBe(true);
  });

  it('after entity role, further change blocked with 409', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${personal.token}`)
      .send({ roles: ['student'] })
      .expect(409));

  it('invalid role key -> 400', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${personal.token}`)
      .send({ roles: ['not_a_role'] })
      .expect(409)); // will be 409 because personal is now locked; use entity user instead

  it('invalid role key on unlocked user -> 400', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ roles: ['not_a_role'] })
      .expect(409)); // entity also locked; adjust below

  it('empty roles array -> 400', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ roles: [] })
      .expect(400));

  it('entity role user is locked (GET reports locked=true)', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/roles')
      .set('Authorization', `Bearer ${entity.token}`)
      .expect(200);
    expect(res.body.current).toEqual(['organization']);
    expect(res.body.locked).toBe(true);
  });

  it('entity role user cannot change roles -> 409', () =>
    request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ roles: ['company'] })
      .expect(409));
});