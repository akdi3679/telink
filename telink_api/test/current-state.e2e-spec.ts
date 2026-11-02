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
  role: string,
  jobTitle = 'Test Job',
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
      firstName: 'C',
      lastName: 'S',
      role,
      jobTitle,
    })
    .expect(201);
  return { token: done.body.accessToken, userId: done.body.user.id };
}

describe('Current State — primary entries (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const PHONE_S = '+21671' + R;
  const EMAIL_S = `cs-student-${R}@example.com`;
  const PHONE_F = '+21672' + R;
  const EMAIL_F = `cs-freelancer-${R}@example.com`;
  const PHONE_P = '+21673' + R;
  const EMAIL_P = `cs-personal-${R}@example.com`;
  const PHONE_E = '+21674' + R;
  const EMAIL_E = `cs-entity-${R}@example.com`;

  let student: { token: string; userId: string };
  let freelancer: { token: string; userId: string };
  let personal: { token: string; userId: string };
  let entity: { token: string; userId: string };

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

    student = await signup(app, prisma, PHONE_S, EMAIL_S, '111111', 'student');
    freelancer = await signup(app, prisma, PHONE_F, EMAIL_F, '222222', 'freelancer', 'Dev');
    personal = await signup(app, prisma, PHONE_P, EMAIL_P, '333333', 'personal_use');
    entity = await signup(app, prisma, PHONE_E, EMAIL_E, '444444', 'organization');
  });

  afterAll(async () => {
    try {
      for (const email of [EMAIL_S, EMAIL_F, EMAIL_P, EMAIL_E]) {
        const u = await prisma.user.findFirst({ where: { email } });
        if (u) {
          await prisma.userExperience.deleteMany({ where: { userId: u.id } });
          await prisma.userEducation.deleteMany({ where: { userId: u.id } });
          await prisma.userRole.deleteMany({ where: { userId: u.id } });
          await prisma.session.deleteMany({ where: { userId: u.id } });
          await prisma.profile.deleteMany({ where: { userId: u.id } });
          await prisma.user.delete({ where: { id: u.id } });
        }
      }
      await prisma.pendingSignup.deleteMany({
        where: { email: { in: [EMAIL_S, EMAIL_F, EMAIL_P, EMAIL_E] } },
      });
    } catch {
      /* ignore */
    }
    if (app) await app.close();
  });

  it('signup as student creates 1 Education isPrimary=true, 0 Experience', async () => {
    const edu = await prisma.userEducation.findMany({
      where: { userId: student.userId, isPrimary: true },
    });
    expect(edu.length).toBe(1);
    expect(edu[0].school).toBe('');
    const exp = await prisma.userExperience.findMany({
      where: { userId: student.userId },
    });
    expect(exp.length).toBe(0);
  });

  it('signup as freelancer creates 1 Experience isPrimary=true role=freelancer, 0 Education', async () => {
    const exp = await prisma.userExperience.findMany({
      where: { userId: freelancer.userId, isPrimary: true },
    });
    expect(exp.length).toBe(1);
    expect(exp[0].role).toBe('freelancer');
    expect(exp[0].jobTitle).toBe('Dev');
    const edu = await prisma.userEducation.findMany({
      where: { userId: freelancer.userId },
    });
    expect(edu.length).toBe(0);
  });

  it('signup as personal_use creates 0 Education, 0 Experience', async () => {
    const edu = await prisma.userEducation.findMany({
      where: { userId: personal.userId },
    });
    const exp = await prisma.userExperience.findMany({
      where: { userId: personal.userId },
    });
    expect(edu.length).toBe(0);
    expect(exp.length).toBe(0);
  });

  it('signup as organization creates 1 primary WORK Experience, 0 Education', async () => {
    const edu = await prisma.userEducation.findMany({
      where: { userId: entity.userId },
    });
    const exp = await prisma.userExperience.findMany({
      where: { userId: entity.userId, isPrimary: true },
    });
    expect(edu.length).toBe(0);
    expect(exp.length).toBe(1);
    expect(exp[0].role).toBe('organization');
  });

  it('entity account POST /profile/experience -> 403', () =>
    request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ jobTitle: 'X', companyName: 'Y' })
      .expect(403));

  it('entity account POST /profile/education -> 403', () =>
    request(app.getHttpServer())
      .post('/profile/education')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ school: 'X' })
      .expect(403));

  it('freelancer adds secondary Experience (isPrimary false)', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${freelancer.token}`)
      .send({ jobTitle: 'Side Gig', companyName: 'Acme' })
      .expect(201);
    expect(res.body.isPrimary).toBe(false);
  });

  it('freelancer adds secondary Experience with isPrimary=true -> swaps primary + role', async () => {
    await request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${freelancer.token}`)
      .send({
        jobTitle: 'Founder Job',
        companyName: 'My Startup',
        role: 'entrepreneur',
        isPrimary: true,
      })
      .expect(201);

    const all = await prisma.userExperience.findMany({
      where: { userId: freelancer.userId },
    });
    const primaries = all.filter((e) => e.isPrimary);
    expect(primaries.length).toBe(1);
    expect(primaries[0].jobTitle).toBe('Founder Job');

    const roles = await prisma.userRole.findMany({
      where: { userId: freelancer.userId },
    });
    expect(roles.length).toBe(1);
    expect(roles[0].role).toBe('entrepreneur');
  });

  it('personal user switches role to personal_use -> isPrimary cleared on all entries', async () => {
    await request(app.getHttpServer())
      .patch('/profile/roles')
      .set('Authorization', `Bearer ${freelancer.token}`)
      .send({ role: 'personal_use' })
      .expect(200);

    const primariesExp = await prisma.userExperience.findMany({
      where: { userId: freelancer.userId, isPrimary: true },
    });
    const primariesEdu = await prisma.userEducation.findMany({
      where: { userId: freelancer.userId, isPrimary: true },
    });
    expect(primariesExp.length).toBe(0);
    expect(primariesEdu.length).toBe(0);
  });

  it('student adds an Experience with isPrimary=true -> role becomes that Experience role', async () => {
    const res = await request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${student.token}`)
      .send({
        jobTitle: 'First Job',
        companyName: 'First Co',
        role: 'employee',
        isPrimary: true,
      })
      .expect(201);
    expect(res.body.isPrimary).toBe(true);

    const primEdu = await prisma.userEducation.findMany({
      where: { userId: student.userId, isPrimary: true },
    });
    expect(primEdu.length).toBe(0);

    const roles = await prisma.userRole.findMany({
      where: { userId: student.userId },
    });
    expect(roles[0].role).toBe('employee');
  });

  it('entity can PATCH primary Experience without losing role', async () => {
    const exp = await prisma.userExperience.findMany({
      where: { userId: entity.userId, isPrimary: true },
    });
    expect(exp.length).toBe(1);
    const res = await request(app.getHttpServer())
      .patch(`/profile/experience/${exp[0].id}`)
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ companyName: 'Acme Org', jobTitle: 'Our mission' })
      .expect(200);
    expect(res.body.companyName).toBe('Acme Org');
    expect(res.body.jobTitle).toBe('Our mission');

    const roles = await prisma.userRole.findMany({
      where: { userId: entity.userId },
    });
    expect(roles[0].role).toBe('organization');
  });

  it('entity CANNOT POST new Experience (still 403)', () =>
    request(app.getHttpServer())
      .post('/profile/experience')
      .set('Authorization', `Bearer ${entity.token}`)
      .send({ jobTitle: 'X', companyName: 'Y' })
      .expect(403));
});