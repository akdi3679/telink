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
    firstName: 'F', lastName: 'T', role: 'employee', jobTitle: 'Engineer',
  }).expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Experience + Education new fields (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let user: { token: string; userId: string };

  const PHONE = '+21691' + R;
  const EMAIL = `ft-${R}@example.com`;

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
        await prisma.userExperience.deleteMany({ where: { userId: u.id } });
        await prisma.userEducation.deleteMany({ where: { userId: u.id } });
        await prisma.userRole.deleteMany({ where: { userId: u.id } });
        await prisma.session.deleteMany({ where: { userId: u.id } });
        await prisma.profile.deleteMany({ where: { userId: u.id } });
        await prisma.user.delete({ where: { id: u.id } });
      }
      await prisma.pendingSignup.deleteMany({ where: { email: EMAIL } });
    } catch { /* ignore */ }
    if (app) await app.close();
  });

  it('create experience with hoursPerWeek + companyWebsite + endDate + currentlyWorking', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        jobTitle: 'Senior Engineer',
        companyName: 'Acme Inc',
        location: 'Tunis',
        country: 'TN',
        startDate: '2022-01-01',
        endDate: '2024-06-30',
        currentlyWorking: false,
        companyWebsite: 'https://acme.example.com',
        hoursPerWeek: 40,
        description: 'Built things.',
      })
      .expect(201);
    expect(res.body.jobTitle).toBe('Senior Engineer');
    expect(res.body.hoursPerWeek).toBe(40);
    expect(res.body.companyWebsite).toBe('https://acme.example.com');
    expect(res.body.currentlyWorking).toBe(false);
  });

  it('create education with location + country + currentlyStudying', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/education')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        school: 'ENIT',
        degree: 'Master',
        fieldOfStudy: 'Computer Science',
        location: 'Tunis',
        country: 'TN',
        startDate: '2018-09-01',
        currentlyStudying: false,
        description: 'Graduated.',
      })
      .expect(201);
    expect(res.body.school).toBe('ENIT');
    expect(res.body.location).toBe('Tunis');
    expect(res.body.country).toBe('TN');
    expect(res.body.currentlyStudying).toBe(false);
  });

  it('update experience with hoursPerWeek preserved', async () => {
    const created = await request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ jobTitle: 'Dev', companyName: 'X', hoursPerWeek: 20 })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/profile/experience/${created.body.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ hoursPerWeek: 35 })
      .expect(200);
    expect(updated.body.hoursPerWeek).toBe(35);
    expect(updated.body.companyName).toBe('X');
  });

  it('rejects hoursPerWeek > 168', () =>
    request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ jobTitle: 'Dev', companyName: 'X', hoursPerWeek: 200 })
      .expect(400));

  it('rejects negative hoursPerWeek', () =>
    request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ jobTitle: 'Dev', companyName: 'X', hoursPerWeek: -5 })
      .expect(400));
});