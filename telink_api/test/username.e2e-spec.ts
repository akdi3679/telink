import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(300000);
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
    firstName: 'U', lastName: 'N', role: 'student', jobTitle: 'Dev',
  }).expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Username (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let alice: { token: string; userId: string };
  let bob: { token: string; userId: string };

  const ALICE_NAME = `alice_${R}`;
  const ALICE_NEW = `alice2_${R}`;
  const BOB_NAME = `bob_${R}`;
  const PHONE_A = '+21691' + R;
  const EMAIL_A = `ua-${R}@example.com`;
  const PHONE_B = '+21692' + R;
  const EMAIL_B = `ub-${R}@example.com`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.STEPUP_ENFORCED = 'false';
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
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
          await prisma.profile.updateMany({ where: { userId: u.id }, data: { username: null } });
          await prisma.session.deleteMany({ where: { userId: u.id } });
          await prisma.profile.deleteMany({ where: { userId: u.id } });
          await prisma.user.delete({ where: { id: u.id } });
        }
      }
      await prisma.pendingSignup.deleteMany({ where: { email: { in: [EMAIL_A, EMAIL_B] } } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('alice sets valid username -> 200', async () => {
    const res = await request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ username: ALICE_NAME }).expect(200);
    expect(res.body.profile.username).toBe(ALICE_NAME);
  });

  it('bob sees alice username via GET /users/:id', async () => {
    const res = await request(app.getHttpServer()).get(`/users/${alice.userId}`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(res.body.profile.username).toBe(ALICE_NAME);
  });

  it('alice updates username -> 200, old name freed', async () => {
    await prisma.profile.update({ where: { userId: alice.userId }, data: { usernameChangedAt: null } });
    await request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ username: ALICE_NEW }).expect(200);
    const avail = await request(app.getHttpServer())
      .get(`/users/username/${ALICE_NAME}/available`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(avail.body.available).toBe(true);
  });

  it('alice unsets via null -> 200, username null', async () => {
    await prisma.profile.update({ where: { userId: alice.userId }, data: { usernameChangedAt: null } });
    const res = await request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ username: null }).expect(200);
    expect(res.body.profile.username).toBeNull();
  });

  it('bob tries alice2 name -> 409', async () => {
    await prisma.profile.update({ where: { userId: alice.userId }, data: { usernameChangedAt: null } });
    await request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${alice.token}`).send({ username: ALICE_NEW }).expect(200);
    await request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: ALICE_NEW }).expect(409);
  });

  it('uppercase -> 400', () =>
    request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: 'ALICE' }).expect(400));

  it('too short -> 400', () =>
    request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: 'ab' }).expect(400));

  it('has space -> 400', () =>
    request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: 'a b c' }).expect(400));

  it('empty string -> 400', () =>
    request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: '' }).expect(400));

  it('reserved name -> 409', () =>
    request(app.getHttpServer()).patch('/users/me')
      .set('Authorization', `Bearer ${bob.token}`).send({ username: 'admin' }).expect(409));

  it('availability true for free name', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/username/free_${R}/available`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(res.body.available).toBe(true);
  });

  it('availability false for taken name', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/username/${ALICE_NEW}/available`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(res.body.available).toBe(false);
  });

  it('availability false for invalid format', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/username/X/available`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(res.body.available).toBe(false);
  });

  it('auto-gen on signup: username exists with format, usernameChangedAt null', async () => {
    const u = await prisma.user.findFirst({ where: { email: EMAIL_B } });
    expect(u).toBeTruthy();
    const p = await prisma.profile.findUnique({ where: { userId: u!.id } });
    expect(p?.username).toBeTruthy();
    expect(p?.username).toMatch(/^[a-z0-9_]{3,30}$/);
    expect(p?.usernameChangedAt).toBeNull();
  });

  it('first change is allowed and sets usernameChangedAt', async () => {
    const newName = 'firstchg_' + Date.now().toString(36);
    const res = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', 'Bearer ' + bob.token)
      .send({ username: newName })
      .expect(200);
    expect(res.body.profile.username).toBe(newName);
    expect(res.body.profile.usernameChangedAt).toBeTruthy();
  });

  it('immediate second change is blocked (409 with cooldown date)', async () => {
    const res = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', 'Bearer ' + bob.token)
      .send({ username: 'another_' + Date.now().toString(36) })
      .expect(409);
    expect(res.body.message).toMatch(/can be changed again/i);
  });

  it('stranger does not see usernameChangedAt', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/' + alice.userId)
      .set('Authorization', 'Bearer ' + bob.token)
      .expect(200);
    expect(res.body.profile.username).toBeTruthy();
    expect(res.body.profile.usernameChangedAt).toBeUndefined();
  });

  it('owner sees usernameChangedAt via GET /users/me', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', 'Bearer ' + alice.token)
      .expect(200);
    expect(res.body.profile.usernameChangedAt).toBeTruthy();
  });
  it('availability false for reserved name', async () => {
    const res = await request(app.getHttpServer())
      .get(`/users/username/admin/available`)
      .set('Authorization', `Bearer ${bob.token}`).expect(200);
    expect(res.body.available).toBe(false);
  });
});