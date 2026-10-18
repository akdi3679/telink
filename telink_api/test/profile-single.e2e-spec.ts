import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(180000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21695' + rand();
const EMAIL = `single-${rand()}@example.com`;
const PASSWORD = 'TestP@ssw0rd2025';

describe('Profile single (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.STEPUP_ENFORCED = 'false';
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

    const code = '998877';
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
        firstName: 'Single',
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
        await prisma.userMedical.deleteMany({ where: { userId: u.id } });
        await prisma.userEarnings.deleteMany({ where: { userId: u.id } });
        await prisma.userCallSmsPrefs.deleteMany({ where: { userId: u.id } });
        await prisma.userPrivacyPrefs.deleteMany({ where: { userId: u.id } });
        await prisma.userNotificationPrefs.deleteMany({ where: { userId: u.id } });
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

  // ---------------------------------------------------------------------------
  // Medical
  // ---------------------------------------------------------------------------
  describe('Medical', () => {
    it('GET without token -> 401', () =>
      request(app.getHttpServer()).get('/profile/medical').expect(401));

    it('GET with token, no row -> defaults', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/medical')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.blood).toBeNull();
      expect(res.body.organDonor).toBe(false);
    });

    it('PUT stores encrypted, GET returns plaintext', async () => {
      await request(app.getHttpServer())
        .put('/profile/medical')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          blood: 'O+',
          allergies: 'peanuts',
          organDonor: true,
        })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get('/profile/medical')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.blood).toBe('O+');
      expect(res.body.allergies).toBe('peanuts');
      expect(res.body.organDonor).toBe(true);

      // verify ciphertext in DB, not plaintext
      const dbRow = await prisma.userMedical.findUnique({
        where: { userId },
      });
      expect(dbRow?.bloodEnc).not.toBe('O+');
      expect(dbRow?.allergiesEnc).not.toBe('peanuts');
      expect(dbRow?.bloodEnc).toBeTruthy();
    });

    it('PUT with step-up enforced and no elevation -> 403', async () => {
      process.env.STEPUP_ENFORCED = 'true';
      try {
        await request(app.getHttpServer())
          .get('/profile/medical')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(403);
      } finally {
        process.env.STEPUP_ENFORCED = 'false';
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Earnings
  // ---------------------------------------------------------------------------
  describe('Earnings', () => {
    it('GET defaults', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/earnings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.hourlyRate).toBeNull();
      expect(res.body.currency).toBe('TND');
    });

    it('PUT then GET round-trips', async () => {
      await request(app.getHttpServer())
        .put('/profile/earnings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ hourlyRate: 45.5, currency: 'eur' })
        .expect(200);
      const res = await request(app.getHttpServer())
        .get('/profile/earnings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.hourlyRate).toBe(45.5);
      expect(res.body.currency).toBe('EUR');
    });
  });

  // ---------------------------------------------------------------------------
  // Call SMS preferences
  // ---------------------------------------------------------------------------
  describe('Call-SMS prefs', () => {
    it('GET defaults', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/call-sms')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.instantMessage).toBe(true);
      expect(res.body.callSound).toBeNull();
    });

    it('PUT then GET round-trips', async () => {
      await request(app.getHttpServer())
        .put('/profile/preferences/call-sms')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ callSound: 'chime', instantMessage: false })
        .expect(200);
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/call-sms')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.callSound).toBe('chime');
      expect(res.body.instantMessage).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Privacy preferences
  // ---------------------------------------------------------------------------
  describe('Privacy prefs', () => {
    it('GET defaults', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/privacy')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.showPhone).toBe(true);
      expect(res.body.allowMessagesFrom).toBe('everyone');
    });

    it('PUT then GET round-trips', async () => {
      await request(app.getHttpServer())
        .put('/profile/preferences/privacy')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ showPhone: false, allowMessagesFrom: 'connections' })
        .expect(200);
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/privacy')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.showPhone).toBe(false);
      expect(res.body.allowMessagesFrom).toBe('connections');
    });

    it('PUT rejects bad allowMessagesFrom -> 400', () =>
      request(app.getHttpServer())
        .put('/profile/preferences/privacy')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ allowMessagesFrom: 'anyone' })
        .expect(400));
  });

  // ---------------------------------------------------------------------------
  // Notification preferences
  // ---------------------------------------------------------------------------
  describe('Notification prefs', () => {
    it('GET defaults', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/notifications')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.pushEnabled).toBe(true);
      expect(res.body.newsDigest).toBe(true);
    });

    it('PUT then GET round-trips', async () => {
      await request(app.getHttpServer())
        .put('/profile/preferences/notifications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ pushEnabled: false, newsDigest: false })
        .expect(200);
      const res = await request(app.getHttpServer())
        .get('/profile/preferences/notifications')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.pushEnabled).toBe(false);
      expect(res.body.newsDigest).toBe(false);
      expect(res.body.emailEnabled).toBe(true); // unchanged default
    });
  });
});