import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(300000);
const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21695' + rand();
const EMAIL = `services-${rand()}@example.com`;
const PASSWORD = 'TestP@ssw0rd2025';

describe('Services (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    const start = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .send({ phone: PHONE, email: EMAIL })
      .expect(201);
    const code = '112233';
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
        firstName: 'Svc',
        lastName: 'Tester',
        role: 'student',
        jobTitle: 'Dev',
      })
      .expect(201);
    accessToken = done.body.accessToken;
  });

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({ where: { email: EMAIL } });
      if (u) {
        await prisma.userService.deleteMany({ where: { userId: u.id } });
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({ where: { email: EMAIL } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('create service -> 201 with all fields', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Plumbing repair',
        description: 'Fix leaky taps and pipes',
        location: 'Tunis',
        timeFrom: '09:00',
        timeTo: '17:00',
        limitations: ['No materials included', 'No emergency calls after 20:00'],
        isFree: false,
        price: 45.5,
        currency: 'TND',
        serviceType: 'paid',
      })
      .expect(201);
    expect(res.body.title).toBe('Plumbing repair');
    expect(res.body.price).toBe(45.5);
    expect(Array.isArray(res.body.limitations)).toBe(true);
    expect(res.body.limitations.length).toBe(2);
  });

  it('list -> 200 with array containing the created service', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('create free service -> price null', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Free advice',
        isFree: true,
        serviceType: 'volunteer',
      })
      .expect(201);
    expect(res.body.isFree).toBe(true);
    expect(res.body.price).toBeNull();
  });

  it('create without title -> 400', () =>
    request(app.getHttpServer())
      .post('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ serviceType: 'paid' })
      .expect(400));

  it('create without serviceType -> 400', () =>
    request(app.getHttpServer())
      .post('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'X' })
      .expect(400));

  it('PATCH updates title', async () => {
    const list = await request(app.getHttpServer())
      .get('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const id = list.body[0].id;
    const res = await request(app.getHttpServer())
      .patch(`/profile/services/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Updated service title' })
      .expect(200);
    expect(res.body.title).toBe('Updated service title');
  });

  it('DELETE -> 204, then list no longer contains it', async () => {
    const list = await request(app.getHttpServer())
      .get('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const id = list.body[0].id;
    await request(app.getHttpServer())
      .delete(`/profile/services/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);
    const after = await request(app.getHttpServer())
      .get('/profile/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(after.body.some((s: any) => s.id === id)).toBe(false);
  });

  it('GET /profile/me includes services array', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(Array.isArray(res.body.services)).toBe(true);
  });
});