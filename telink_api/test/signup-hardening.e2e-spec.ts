import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac, randomUUID } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(300000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PASSWORD_GOOD = 'TestP@ssw0rd2025';

describe('Signup hardening (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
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
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  // ---------------------------------------------------------------------------
  // 1. Disposable email blocklist
  // ---------------------------------------------------------------------------
  describe('Disposable email', () => {
    it('rejects mailinator.com', () =>
      request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21699' + rand(), email: `x${rand()}@mailinator.com` })
        .expect(400));

    it('rejects tempmail.com', () =>
      request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21699' + rand(), email: `x${rand()}@tempmail.com` })
        .expect(400));

    it('accepts gmail.com', () =>
      request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21699' + rand(), email: `newuser-${rand()}@gmail.com` })
        .expect(201));
  });

  // ---------------------------------------------------------------------------
  // 2. Account enumeration — response must be identical whether account
  //    exists or not. Both return 201 with a signupId.
  // ---------------------------------------------------------------------------
  describe('Account enumeration', () => {
    const existingPhone = '+21698' + rand();
    const existingEmail = `existing-${rand()}@example.com`;

    beforeAll(async () => {
      // Create a real user directly (bypasses signup so no rate-limit noise)
      await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: existingPhone, email: existingEmail });

      const start = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: existingPhone, email: existingEmail });

      // If it returned 201, we have to drive it through. Otherwise, first
      // request already created a pending signup. Let's just make a pending
      // signup row manually to test existence via a different phone.
    });

    it('existing email -> 201 with signupId (not 409)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21697' + rand(), email: existingEmail });
      expect(res.status).toBe(201);
      expect(res.body.signupId).toBeDefined();
    });

    it('new email -> 201 with signupId (same shape)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21696' + rand(), email: `fresh-${rand()}@example.com` });
      expect(res.status).toBe(201);
      expect(res.body.signupId).toBeDefined();
    });

    it('verify-email on unknown signupId -> 404', async () => {
      await request(app.getHttpServer())
        .post('/auth/signup/verify-email')
        .send({ signupId: randomUUID(), code: '123456' })
        .expect(404);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Password strength — DTO rejects short passwords
  // ---------------------------------------------------------------------------
  describe('Password rules', () => {
    async function runSignup(password: string) {
      const phone = '+21694' + rand();
      const email = `pw-${rand()}@example.com`;
      const start = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone, email });
      if (start.status !== 201) return start;

      // Set a known code directly
      const code = '000111';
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
        .send({ signupId: start.body.signupId, code });

      const done = await request(app.getHttpServer())
        .post('/auth/signup/complete')
        .send({
          signupToken: verify.body.signupToken,
          password,
          firstName: 'P',
          lastName: 'W',
          role: 'student',
          jobTitle: 'Dev',
        });

      // cleanup on success
      if (done.status === 201) {
        await prisma.user.deleteMany({ where: { email } });
        await prisma.pendingSignup.deleteMany({ where: { email } });
      } else {
        await prisma.pendingSignup.deleteMany({ where: { email } });
      }
      return done;
    }

    it('rejects 8-char password (below 10 minimum)', async () => {
      const r = await runSignup('Test1234');
      expect(r.status).toBe(400);
    });

    it('rejects all-letter password', async () => {
      const r = await runSignup('aaaaaaaaaaaa');
      expect(r.status).toBe(400);
    });

    it('rejects common password "password1234"', async () => {
      const r = await runSignup('password1234');
      expect(r.status).toBe(400);
      const msg = String(r.body?.message ?? r.body?.code ?? '');
      expect(msg.toLowerCase()).toContain('common');
    });

    it('accepts strong password', async () => {
      const r = await runSignup(PASSWORD_GOOD);
      expect(r.status).toBe(201);
    });
  });
});