import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService, passwordHash as argonHash } from '@telink/core';

const PASSWORD = 'TestPass12345';

async function seedUser(
  prisma: PrismaService,
  opts: { phone: string; email: string; username: string },
): Promise<string> {
  const hash = await argonHash(PASSWORD);
  const user = await prisma.user.create({
    data: {
      phone: opts.phone,
      email: opts.email,
      emailVerified: true,
      phoneVerified: false,
      passwordHash: hash,
      profile: {
        create: {
          firstName: 'Test',
          lastName: 'User',
          role: 'employee',
          jobTitle: 'Software developer',
          username: opts.username,
          profileCompleted: true,
        },
      },
    },
  });
  return user.id;
}

describe('Username login (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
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
      where: { email: { contains: 'username-login-' } },
    });
    await app.close();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { contains: 'username-login-' } },
    });
  });

  it('login by email works (regression)', async () => {
    await seedUser(prisma, {
      phone: '+21699101101',
      email: 'username-login-1@test.local',
      username: 'ulogin_user1',
    });
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-1')
      .send({ identifier: 'username-login-1@test.local', password: PASSWORD })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
    expect(typeof res.body.accessToken).toBe('string');
  });

  it('login by phone works (regression)', async () => {
    await seedUser(prisma, {
      phone: '+21699101102',
      email: 'username-login-2@test.local',
      username: 'ulogin_user2',
    });
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-2')
      .send({ identifier: '+21699101102', password: PASSWORD })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('login by username works (new)', async () => {
    await seedUser(prisma, {
      phone: '+21699101103',
      email: 'username-login-3@test.local',
      username: 'ulogin_user3',
    });
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-3')
      .send({ identifier: 'ulogin_user3', password: PASSWORD })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.profile?.username).toBe('ulogin_user3');
  });

  it('login by uppercase username works (case-insensitive)', async () => {
    await seedUser(prisma, {
      phone: '+21699101104',
      email: 'username-login-4@test.local',
      username: 'ulogin_user4',
    });
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-4')
      .send({ identifier: 'ULOGIN_USER4', password: PASSWORD })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('login by username with wrong password → 401', async () => {
    await seedUser(prisma, {
      phone: '+21699101105',
      email: 'username-login-5@test.local',
      username: 'ulogin_user5',
    });
    await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-5')
      .send({ identifier: 'ulogin_user5', password: 'WrongPassword1' })
      .expect(401);
  });

  it('login by non-existent username → 401 (no info leak)', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-device-id', 'e2e-ulogin-6')
      .send({ identifier: 'never_existed_xyz', password: PASSWORD })
      .expect(401);
  });
});