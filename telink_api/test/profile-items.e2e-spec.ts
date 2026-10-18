import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService } from '@telink/core';

jest.setTimeout(180000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
const PHONE = '+21693' + rand();
const EMAIL = `items-${rand()}@example.com`;
const PASSWORD = 'TestP@ssw0rd2025';

interface Case {
  label: string;
  path: string;
  create: Record<string, unknown>;
  update: Record<string, unknown>;
  expectField: string;
  expectValue: unknown;
}

const CASES: Case[] = [
  { label: 'skills',           path: 'skills',           create: { name: 'TypeScript', level: 'expert' },     update: { level: 'advanced' },       expectField: 'level',  expectValue: 'advanced' },
  { label: 'education',        path: 'education',        create: { school: 'MIT' },                            update: { degree: 'BSc' },           expectField: 'degree', expectValue: 'BSc' },
  { label: 'experience',       path: 'experience',       create: { jobTitle: 'Dev', companyName: 'Acme' },    update: { location: 'Tunis' },       expectField: 'location', expectValue: 'Tunis' },
  { label: 'hobbies',          path: 'hobbies',          create: { name: 'Chess' },                            update: { name: 'Go' },              expectField: 'name',   expectValue: 'Go' },
  { label: 'interests',        path: 'interests',        create: { name: 'AI' },                               update: { name: 'ML' },              expectField: 'name',   expectValue: 'ML' },
  { label: 'travels',          path: 'travels',          create: { country: 'FR', year: 2020 },                update: { year: 2021 },              expectField: 'year',   expectValue: 2021 },
  { label: 'formations',       path: 'formations',       create: { name: 'AWS SAA' },                          update: { issuer: 'Amazon' },        expectField: 'issuer', expectValue: 'Amazon' },
  { label: 'associated-names', path: 'associated-names', create: { label: 'Maiden', value: 'Ben Ali' },        update: { value: 'Trabelsi' },       expectField: 'value',  expectValue: 'Trabelsi' },
];

describe('Profile items (e2e)', () => {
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

    const code = '667788';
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
        firstName: 'Items',
        lastName: 'Tester',
        role: 'student',
        jobTitle: 'Dev',
      })
      .expect(201);

    accessToken = done.body.accessToken;
  });

  afterAll(async () => {
    try {
      const u = await prisma.user.findFirst({
        where: { OR: [{ phone: PHONE }, { email: EMAIL }] },
      });
      if (u) {
        await prisma.userSkill.deleteMany({ where: { userId: u.id } });
        await prisma.userEducation.deleteMany({ where: { userId: u.id } });
        await prisma.userExperience.deleteMany({ where: { userId: u.id } });
        await prisma.userHobby.deleteMany({ where: { userId: u.id } });
        await prisma.userInterest.deleteMany({ where: { userId: u.id } });
        await prisma.userTravel.deleteMany({ where: { userId: u.id } });
        await prisma.userFormation.deleteMany({ where: { userId: u.id } });
        await prisma.userAssociatedName.deleteMany({ where: { userId: u.id } });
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

  for (const c of CASES) {
    describe(c.label, () => {
      let id: string;

      it('create -> 201', async () => {
        const res = await request(app.getHttpServer())
          .post(`/profile/${c.path}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(c.create)
          .expect(201);
        expect(res.body.id).toBeDefined();
        id = res.body.id;
      });

      it('list -> 200 contains created row', async () => {
        const res = await request(app.getHttpServer())
          .get(`/profile/${c.path}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.some((r: { id: string }) => r.id === id)).toBe(true);
      });

      it('update -> 200 with new value', async () => {
        const res = await request(app.getHttpServer())
          .patch(`/profile/${c.path}/${id}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(c.update)
          .expect(200);
        expect(res.body[c.expectField]).toEqual(c.expectValue);
      });

      it('delete -> 204, then list no longer contains it', async () => {
        await request(app.getHttpServer())
          .delete(`/profile/${c.path}/${id}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(204);
        const res = await request(app.getHttpServer())
          .get(`/profile/${c.path}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);
        expect(res.body.some((r: { id: string }) => r.id === id)).toBe(false);
      });
    });
  }

  it('cross-user: another user cannot update a row they do not own', async () => {
    // Create a skill as user A
    const create = await request(app.getHttpServer())
      .post('/profile/skills')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'TS' })
      .expect(201);
    const skillId = create.body.id;

    // Register a second user
    const rand2 = rand();
    const PHONE2 = '+21694' + rand2;
    const EMAIL2 = `items2-${rand2}@example.com`;
    const start2 = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .send({ phone: PHONE2, email: EMAIL2 })
      .expect(201);
    const code2 = '112233';
    const secret = process.env.JWT_SECRET ?? 'dev-only-change-me-in-production';
    const codeHash2 = createHmac('sha256', secret)
      .update(`${EMAIL2.toLowerCase()}:${code2}`)
      .digest('hex');
    await prisma.pendingSignup.update({
      where: { id: start2.body.signupId },
      data: { codeHash: codeHash2, attempts: 0, verifiedAt: null },
    });
    const verify2 = await request(app.getHttpServer())
      .post('/auth/signup/verify-email')
      .send({ signupId: start2.body.signupId, code: code2 })
      .expect(201);
    const done2 = await request(app.getHttpServer())
      .post('/auth/signup/complete')
      .send({
        signupToken: verify2.body.signupToken,
        password: PASSWORD,
        firstName: 'Other',
        lastName: 'User',
        role: 'student',
        jobTitle: 'Dev',
      })
      .expect(201);
    const token2 = done2.body.accessToken;

    // User B tries to update user A's skill
    await request(app.getHttpServer())
      .patch(`/profile/skills/${skillId}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ name: 'hacked' })
      .expect(403);

    // Cleanup second user
    const u2 = await prisma.user.findFirst({ where: { email: EMAIL2 } });
    if (u2) {
      await prisma.session.deleteMany({ where: { userId: u2.id } });
      await prisma.profile.deleteMany({ where: { userId: u2.id } });
      await prisma.user.delete({ where: { id: u2.id } });
    }
    await prisma.pendingSignup.deleteMany({ where: { email: EMAIL2 } });

    // Cleanup skill
    await request(app.getHttpServer())
      .delete(`/profile/skills/${skillId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);
  });
});