import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(180000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21692' + rand();
const EMAIL = `profile-${rand()}@example.com`;
const PASSWORD = 'TestP@ssw0rd2025';

describe('Profile (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let userId: string;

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

    const code = '445566';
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
        firstName: 'Prof',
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
      const u = await prisma.user.findFirst({
        where: { OR: [{ phone: PHONE }, { email: EMAIL }] },
      });
      if (u) {
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({
        where: { OR: [{ phone: PHONE }, { email: EMAIL }] },
      });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('GET /profile/me without token -> 401', () =>
    request(app.getHttpServer()).get('/profile/me').expect(401));

  it('GET /profile/me -> 200 with all empty sections', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.user.id).toBe(userId);
    expect(res.body.profile.firstName).toBe('Prof');
    expect(res.body.hasMedical).toBe(false);
    expect(res.body.skills).toEqual([]);
    expect(res.body.education).toEqual([]);
    expect(res.body.experiences).toEqual([]);
    expect(res.body.hobbies).toEqual([]);
    expect(res.body.interests).toEqual([]);
    expect(res.body.travels).toEqual([]);
    expect(res.body.formations).toEqual([]);
    expect(res.body.associatedNames).toEqual([]);
    expect(res.body.earnings).toBeNull();
    expect(res.body.callSmsPrefs).toBeNull();
    expect(res.body.privacyPrefs).toBeNull();
    expect(res.body.notificationPrefs).toBeNull();
  });

  it('GET /profile/completion -> 200 with 12 sections, low percent', async () => {
    const res = await request(app.getHttpServer())
      .get('/profile/completion')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(typeof res.body.percent).toBe('number');
    expect(res.body.percent).toBeLessThan(15);
    expect(Array.isArray(res.body.sections)).toBe(true);
    expect(res.body.sections.length).toBe(12);
    const keys = res.body.sections.map((s: { key: string }) => s.key);
    expect(keys).toEqual([
      'base', 'medical', 'earnings', 'skills', 'education', 'experience',
      'hobbies', 'interests', 'travels', 'formations', 'associated-names',
      'preferences',
    ]);
    const base = res.body.sections.find((s: { key: string }) => s.key === 'base');
    expect(base.filled).toBeGreaterThanOrEqual(4);
    expect(base.total).toBe(14);
  });
});