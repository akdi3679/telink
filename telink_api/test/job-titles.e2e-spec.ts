import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(300000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');

// supertest does not buffer non-JSON responses into `res.text` by default.
// This parser tells it to collect the body as a UTF-8 string.
function parseSvgAsText(res: any, cb: (err: Error | null, body: string) => void) {
  res.setEncoding('utf8');
  let data = '';
  res.on('data', (chunk: string) => (data += chunk));
  res.on('end', () => cb(null, data));
}

describe('Job titles + Avatar (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;

  const R = rand();
  const PHONE = '+21698' + R;
  const EMAIL = `jobtitles-${R}@example.com`;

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

    const code = '334455';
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
        password: 'TestP@ssw0rd2025',
        firstName: 'Job',
        lastName: 'Tester',
        role: 'student',
        jobTitle: 'Dev',
      })
      .expect(201);

    accessToken = done.body.accessToken;
  }, 280000);

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({ where: { email: EMAIL } });
      if (u) {
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({ where: { email: EMAIL } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  // ---------------------------------------------------------------------------
  // Job titles
  // ---------------------------------------------------------------------------
  describe('GET /profile/job-titles', () => {
    it('without token -> 401', () =>
      request(app.getHttpServer()).get('/profile/job-titles?q=taxi').expect(401));

    it('q=taxi returns at least one hit', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/job-titles?q=taxi&limit=5')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      const names = res.body.map((r: { preferred: string }) => r.preferred.toLowerCase());
      expect(names.some((n: string) => n.includes('taxi'))).toBe(true);
    });

    it('q too short (<2 chars) returns empty array', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/job-titles?q=a')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body).toEqual([]);
    });

    it('nonsense query returns empty array', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/job-titles?q=zzzzzzqqqqqq1234')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body).toEqual([]);
    });

    it('each hit has the expected shape', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile/job-titles?q=engineer&limit=3')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      const row = res.body[0];
      expect(row).toHaveProperty('id');
      expect(row).toHaveProperty('preferred');
      expect(Array.isArray(row.altLabels)).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Avatar
  // ---------------------------------------------------------------------------
  describe('GET /avatar/notionists/:seed.svg', () => {
    it('returns 200 with SVG content type', async () => {
      const res = await request(app.getHttpServer())
        .get('/avatar/notionists/test-user-123.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      expect(res.headers['content-type']).toMatch(/svg/);
      expect(res.body).toContain('<svg');
      expect((res.body as string).length).toBeGreaterThan(200);
    });

    it('same seed -> same SVG (deterministic)', async () => {
      const a = await request(app.getHttpServer())
        .get('/avatar/notionists/deterministic-seed.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      const b = await request(app.getHttpServer())
        .get('/avatar/notionists/deterministic-seed.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      expect(a.body).toBe(b.body);
      expect((a.body as string).length).toBeGreaterThan(200);
    });

    it('different seed -> different SVG', async () => {
      const a = await request(app.getHttpServer())
        .get('/avatar/notionists/user-a.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      const b = await request(app.getHttpServer())
        .get('/avatar/notionists/user-b.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      expect(a.body).not.toBe(b.body);
    });

    it('unknown style falls back to notionists', async () => {
      const res = await request(app.getHttpServer())
        .get('/avatar/does-not-exist/some-seed.svg')
        .buffer(true)
        .parse(parseSvgAsText as any)
        .expect(200);
      expect(res.body).toContain('<svg');
    });
  });
});