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
      firstName: 'Net',
      lastName: 'Work',
      role: 'employee',
      jobTitle: 'Engineer',
    })
    .expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Network (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let alice: { token: string; userId: string };
  let bob: { token: string; userId: string };

  const PHONE_A = '+21681' + R;
  const EMAIL_A = `na-${R}@example.com`;
  const PHONE_B = '+21682' + R;
  const EMAIL_B = `nb-${R}@example.com`;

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
    alice = await signup(app, prisma, PHONE_A, EMAIL_A, '111111');
    bob = await signup(app, prisma, PHONE_B, EMAIL_B, '222222');
  });

  afterAll(async () => {
    try {
      for (const email of [EMAIL_A, EMAIL_B]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.networkEdge.deleteMany({
            where: { OR: [{ fromId: u.id }, { toId: u.id }] },
          });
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

  // ---------- follow ----------
  it('follow: creates active edge, status.following=true', async () => {
    const res = await request(app.getHttpServer())
      .post(`/network/follow/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(res.body.following).toBe(true);
  });

  it('follow: idempotent - second call 409', () =>
    request(app.getHttpServer())
      .post(`/network/follow/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(409));

  it('counts: bob has 1 follower, alice 0 followers', async () => {
    const bobView = await request(app.getHttpServer())
      .get(`/network/counts/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(bobView.body.followers).toBe(1);
    const aliceView = await request(app.getHttpServer())
      .get(`/network/counts/${alice.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(aliceView.body.followers).toBe(0);
  });

  // ---------- connect ----------
  it('connect: request pending, then accept makes both active', async () => {
    await request(app.getHttpServer())
      .post(`/network/connect/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);

    const pending = await request(app.getHttpServer())
      .get(`/network/status/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(pending.body.connectStatus).toBe('pending_outgoing');

    await request(app.getHttpServer())
      .post(`/network/connect/${alice.userId}/accept`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);

    const connected = await request(app.getHttpServer())
      .get(`/network/status/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(connected.body.connectStatus).toBe('connected');
  });

  it('counts: both users now have 1 connection', async () => {
    const a = await request(app.getHttpServer())
      .get(`/network/counts/${alice.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(a.body.connections).toBe(1);
    const b = await request(app.getHttpServer())
      .get(`/network/counts/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(b.body.connections).toBe(1);
  });

  // ---------- friend ----------
  it('friend: request+accept, then status.friendStatus=friends', async () => {
    await request(app.getHttpServer())
      .post(`/network/friend/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/network/friend/${alice.userId}/accept`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);
    const res = await request(app.getHttpServer())
      .get(`/network/status/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(res.body.friendStatus).toBe('friends');
  });

  // ---------- friend visibility in counts ----------
  it('counts: owner sees friends, stranger does not', async () => {
    const owner = await request(app.getHttpServer())
      .get(`/network/counts/${alice.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(owner.body.friends).toBe(1);

    const stranger = await request(app.getHttpServer())
      .get(`/network/counts/${alice.userId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(200);
    expect(stranger.body.friends).toBeUndefined();
  });

  // ---------- self-action guards ----------
  it('cannot follow yourself -> 400', () =>
    request(app.getHttpServer())
      .post(`/network/follow/${alice.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(400));

  // ---------- auth guards ----------
  it('GET counts without auth -> 401', () =>
    request(app.getHttpServer())
      .get(`/network/counts/${alice.userId}`)
      .expect(401));

  // ---------- unfollow ----------
  it('unfollow: status.following=false, count back to 0', async () => {
    await request(app.getHttpServer())
      .delete(`/network/follow/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    const res = await request(app.getHttpServer())
      .get(`/network/counts/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .expect(200);
    expect(res.body.followers).toBe(0);
  });
});