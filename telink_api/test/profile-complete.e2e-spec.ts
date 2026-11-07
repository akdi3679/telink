import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHmac } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService, passwordHash as argonHash } from '@telink/core';

const TEST_DEVICE = 'e2e-complete-device-001';
const TEST_PASSWORD = 'TestPass12345';

interface TestUser {
  phone: string;
  email: string;
}

function makeUser(suffix: string): TestUser {
  return {
    phone: `+216991${suffix.padStart(5, '0').slice(0, 5)}`,
    email: `complete-${suffix}@test.local`,
  };
}

async function seedIncompleteUser(
  prisma: PrismaService,
  u: TestUser,
): Promise<string> {
  const hash = await argonHash(TEST_PASSWORD);
  const user = await prisma.user.create({
    data: {
      phone: u.phone,
      email: u.email,
      emailVerified: true,
      phoneVerified: false,
      passwordHash: hash,
      profile: {
        create: {
          firstName: '',
          lastName: '',
          role: '',
          jobTitle: '',
          profileCompleted: false,
        },
      },
    },
  });
  return user.id;
}

describe('Profile completion (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.NODE_ENV = 'test';
    process.env.POW_ENFORCED = 'false';
    process.env.DPOP_ENFORCED = 'false';
    process.env.STEPUP_ENFORCED = 'false';

    const mod = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { contains: 'complete-' } },
        ],
      },
    });
    await app.close();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { contains: 'complete-' } },
    });
  });
  async function loginAndGetToken(u: TestUser): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', TEST_DEVICE)
      .send({ identifier: u.email, password: TEST_PASSWORD })
      .expect(200);
    return res.body.accessToken;
  }

  // ── 1 ─────────────────────────────────────────────────────
  it('POST /profile/complete with valid payload → 201 + profileCompleted:true', async () => {
    const u = makeUser('00001');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    const res = await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Alice',
        lastName: 'Martin',
        role: 'employee',
        jobTitle: 'Software developer',
      })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.profileCompleted).toBe(true);
    expect(res.body.profile.profileCompleted).toBe(true);
    expect(res.body.profile.firstName).toBe('Alice');
    expect(res.body.profile.lastName).toBe('Martin');
    expect(res.body.profile.role).toBe('employee');
  });

  // ── 2 ─────────────────────────────────────────────────────
  it('POST /profile/complete with invalid role → 400', async () => {
    const u = makeUser('00002');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Bob',
        lastName: 'Smith',
        role: 'not_a_real_role',
        jobTitle: 'Software developer',
      })
      .expect(400);
  });

  // ── 3 ─────────────────────────────────────────────────────
  it('POST /profile/complete with invalid jobTitle → 400', async () => {
    const u = makeUser('00003');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Carl',
        lastName: 'Jones',
        role: 'employee',
        jobTitle: 'zzz-not-a-real-job-title-zzz',
      })
      .expect(400);
  });

  // ── 4 ─────────────────────────────────────────────────────
  it('POST /profile/complete twice → 409 on second call', async () => {
    const u = makeUser('00004');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    const body = {
      firstName: 'Dee',
      lastName: 'Lee',
      role: 'employee',
      jobTitle: 'Software developer',
    };

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send(body)
      .expect(201);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send(body)
      .expect(409);
  });

  // ── 5 ─────────────────────────────────────────────────────
  it('POST /profile/complete employee role → creates primary Experience row', async () => {
    const u = makeUser('00005');
    const userId = await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Eve',
        lastName: 'Park',
        role: 'employee',
        jobTitle: 'Software developer',
      })
      .expect(201);

    const exp = await prisma.userExperience.findFirst({
      where: { userId, isPrimary: true },
    });
    expect(exp).not.toBeNull();
    expect(exp!.role).toBe('employee');
  });

  // ── 6 ─────────────────────────────────────────────────────
  it('POST /profile/complete student role → creates primary Education row', async () => {
    const u = makeUser('00006');
    const userId = await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Fay',
        lastName: 'Khan',
        role: 'student',
        jobTitle: 'Software developer',
      })
      .expect(201);

    const edu = await prisma.userEducation.findFirst({
      where: { userId, isPrimary: true },
    });
    expect(edu).not.toBeNull();
  });

  // ── 7 ─────────────────────────────────────────────────────
  it('POST /profile/complete sets username from first+last name slug', async () => {
    const u = makeUser('00007');
    const userId = await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Gus',
        lastName: 'Hall',
        role: 'employee',
        jobTitle: 'Software developer',
      })
      .expect(201);

    const profile = await prisma.profile.findUnique({ where: { userId } });
    expect(profile!.username).toBeTruthy();
    expect(profile!.username!.startsWith('gus_hall')).toBe(true);
  });

  // ── 8 ─────────────────────────────────────────────────────
  it('Incomplete user is BLOCKED on non-whitelisted route (403 PROFILE_INCOMPLETE)', async () => {
    const u = makeUser('00008');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    const res = await request(app.getHttpServer())
      .get('/profile/skills')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .expect(403);

    expect(res.body.code).toBe('PROFILE_INCOMPLETE');
  });

  // ── 9 ─────────────────────────────────────────────────────
  it('Incomplete user can still call /profile/me (whitelisted)', async () => {
    const u = makeUser('00009');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    await request(app.getHttpServer())
      .get('/profile/me')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .expect(200);
  });

  // ── 10 ────────────────────────────────────────────────────
  it('After completion, same route becomes allowed (200)', async () => {
    const u = makeUser('00010');
    await seedIncompleteUser(prisma, u);
    const token = await loginAndGetToken(u);

    const completeRes = await request(app.getHttpServer())
      .post('/profile/complete')
      .set('Authorization', `Bearer ${token}`)
      .set('x-device-id', TEST_DEVICE)
      .send({
        firstName: 'Hal',
        lastName: 'Vas',
        role: 'employee',
        jobTitle: 'Software developer',
      })
      .expect(201);

    const newToken = completeRes.body.accessToken;

    await request(app.getHttpServer())
      .get('/profile/skills')
      .set('Authorization', `Bearer ${newToken}`)
      .set('x-device-id', TEST_DEVICE)
      .expect(200);
  });
});