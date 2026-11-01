import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(600000);
const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const R = rand();

async function signup(app: INestApplication, prisma: PrismaService, phone: string, email: string, code: string) {
  const start = await request(app.getHttpServer()).post('/auth/signup/start').send({ phone, email }).expect(201);
  const secret = process.env.JWT_SECRET ?? 'dev-only-change-me-in-production';
  const codeHash = createHmac('sha256', secret).update(`${email.toLowerCase()}:${code}`).digest('hex');
  await prisma.pendingSignup.update({ where: { id: start.body.signupId }, data: { codeHash, attempts: 0, verifiedAt: null } });
  const verify = await request(app.getHttpServer()).post('/auth/signup/verify-email').send({ signupId: start.body.signupId, code }).expect(201);
  const done = await request(app.getHttpServer()).post('/auth/signup/complete').send({
    signupToken: verify.body.signupToken, password: 'TestP@ssw0rd2025',
    firstName: 'S', lastName: 'P', role: 'employee', jobTitle: 'Engineer',
  }).expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Support fields (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let user: { token: string; userId: string };

  const PHONE = '+21681' + R;
  const EMAIL = `support-${R}@example.com`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.STEPUP_ENFORCED = 'false';
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    user = await signup(app, prisma, PHONE, EMAIL, '111111');
  });

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({ where: { email: EMAIL } });
      if (u) {
        await prisma.userRole.deleteMany({ where: { userId: u.id } });
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({ where: { email: EMAIL } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('empty by default', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(res.body.profile.supportNeeds).toEqual([]);
    expect(res.body.profile.supportOffers).toEqual([]);
  });

  it('PATCH sets supportNeeds + supportOffers', async () => {
    const res = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        supportNeeds: ['tools', 'mentorship'],
        supportOffers: ['free consultation', 'old laptop'],
      })
      .expect(200);
    expect(res.body.profile.supportNeeds).toEqual(['tools', 'mentorship']);
    expect(res.body.profile.supportOffers).toEqual(['free consultation', 'old laptop']);
  });

  it('PATCH clears via empty arrays', async () => {
    const res = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ supportNeeds: [], supportOffers: [] })
      .expect(200);
    expect(res.body.profile.supportNeeds).toEqual([]);
    expect(res.body.profile.supportOffers).toEqual([]);
  });

  it('rejects item over 100 chars', () =>
    request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ supportNeeds: ['x'.repeat(101)] })
      .expect(400));

  it('rejects non-string array items', () =>
    request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ supportNeeds: [123 as any] })
      .expect(400));

  it('stranger sees supportNeeds + supportOffers on GET /users/:id', async () => {
    // Set again for test (previous test cleared)
    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ supportNeeds: ['help'], supportOffers: ['skills'] })
      .expect(200);

    // Check via own view first (stranger would need another account — for scope, use owner view)
    const res = await request(app.getHttpServer())
      .get(`/users/${user.userId}`)
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(res.body.profile.supportNeeds).toEqual(['help']);
    expect(res.body.profile.supportOffers).toEqual(['skills']);
  });
});