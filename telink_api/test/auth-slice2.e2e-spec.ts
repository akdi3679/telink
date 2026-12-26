import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../apps/api/src/app.module';
import { PrismaService, passwordHash } from '@telink/core';

// NOTE: this suite deliberately does NOT override ThrottlerGuard.
// It is the only suite that verifies rate-limit enforcement, so the
// real guard must be active. Suites that make many sequential login
// calls (auth-slice1, auth.e2e-spec) override it instead.

process.env.POW_ENFORCED = 'false';
process.env.DPOP_ENFORCED = 'false';
process.env.STEPUP_ENFORCED = 'false';

const PW = 'Str0ngPass!2026';
const rand = () => Math.random().toString(36).slice(2, 10);
const randomPhone = () => {
  const prefix = [2, 4, 5, 9][Math.floor(Math.random() * 4)];
  const rest = String(Math.floor(Math.random() * 10_000_000)).padStart(7, '0');
  return `+216${prefix}${rest}`;
};

describe('Slice 2 — security & correctness fixes', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const created: string[] = [];

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (created.length) {
      await prisma.user.deleteMany({ where: { id: { in: created } } });
    }
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function mkUser(profileCompleted = true) {
    const r = rand();
    const user = await prisma.user.create({
      data: {
        email: `slice2-${r}@example.com`,
        phone: randomPhone(),
        emailVerified: true,
        passwordHash: await passwordHash(PW),
        profile: {
          create: {
            firstName: 'Slice',
            lastName: 'Two',
            role: profileCompleted ? 'student' : '',
            jobTitle: profileCompleted ? 'Engineer' : '',
            profileCompleted,
          },
        },
      },
      include: { profile: true },
    });
    created.push(user.id);
    return user;
  }

  /** Fails loudly if login didn't succeed — no silent `Bearer undefined`. */
  async function login(identifier: string, device = 'dev-a'): Promise<string> {
    const res = await http()
      .post('/auth/login')
      .set('x-device-id', device)
      .send({ identifier, password: PW });

    if (res.status !== 200 || !res.body?.accessToken) {
      throw new Error(
        `login failed for ${identifier}: ${res.status} ${JSON.stringify(res.body)}`,
      );
    }
    return res.body.accessToken as string;
  }

  // ── P1-13 ────────────────────────────────────────────────
  it('medical visibility defaults blood to private', async () => {
    const u = await mkUser();
    const t = await login(u.email);

    const res = await http()
      .get('/profile/medical')
      .set('Authorization', `Bearer ${t}`)
      .set('x-device-id', 'dev-a')
      .expect(200);

    expect(res.body.visibility).toBeDefined();
    expect(res.body.visibility.blood).toBe('private');
  });

  // ── P1-14 ────────────────────────────────────────────────
  // Must run BEFORE the burst test: the burst exhausts the per-IP
  // throttle bucket, and the throttler answers 429 before JwtAuthGuard
  // gets a chance to answer 401.
  it('username availability requires authentication', async () => {
    await http().get(`/users/username/probe_${rand()}/available`).expect(401);
  });

  it('username availability caps at 10 per minute', async () => {
      const u = await mkUser();
    const t = await login(u.email);

    const LIMIT = 10;
    const BURST = 15;
    let ok = 0;
    let limited = 0;

    for (let i = 0; i < BURST; i++) {
      const res = await http()
        .get(`/users/username/probe_${rand()}/available`)
        .set('Authorization', `Bearer ${t}`);
      if (res.status === 200) ok++;
      else if (res.status === 429) limited++;
      else throw new Error(`unexpected status ${res.status}: ${JSON.stringify(res.body)}`);
    }

    // Robust against leftover state from a previous run inside the same window.
    expect(limited).toBeGreaterThanOrEqual(1);
    expect(ok).toBeLessThanOrEqual(LIMIT);
  });

 
  // ── P1-10 ────────────────────────────────────────────────
  it('step-up enrollment rejects a different device', async () => {
    const u = await mkUser();
    const t = await login(u.email, 'device-a');

    const res = await http()
      .post('/auth/stepup/questions/enroll')
      .set('Authorization', `Bearer ${t}`)
      .set('x-device-id', 'device-b')
      .send({
        questions: [
          { questionKey: 'q1', answer: 'ans1' },
          { questionKey: 'q2', answer: 'ans2' },
          { questionKey: 'q3', answer: 'ans3' },
        ],
      });

    expect(res.status).toBe(403);

    // Prove nothing was written — a 403 that still enrolled would be a bug.
    const count = await prisma.securityQuestion.count({ where: { userId: u.id } });
    expect(count).toBe(0);
  });

  // ── P1-16 ────────────────────────────────────────────────
  it('profile complete creates no experience row for personal_use', async () => {
    // Prerequisites are asserted, not silently skipped. A missing role catalog
    // or empty ESCO table is a real setup gap that must surface.
    const role = await prisma.roleCatalog.findUnique({
      where: { key: 'personal_use' },
    });
    expect(role).toBeTruthy();
    expect(role!.active).toBe(true);

    const jt = await prisma.jobTitle.findFirst({ select: { preferred: true } });
    expect(jt).toBeTruthy(); // run scripts/load-esco.ts if this fails

    const u = await mkUser(false);
    const t = await login(u.email);

    // The call MUST succeed — otherwise "0 rows" proves nothing.
    await http()
      .post('/profile/complete')
      .set('Authorization', `Bearer ${t}`)
      .set('x-device-id', 'dev-a')
      .send({
        firstName: 'Personal',
        lastName: 'User',
        role: 'personal_use',
               jobTitle: jt!.preferred,
      })
      .expect(201); // NestJS POST default; endpoint creates UserRole rows

    const profile = await prisma.profile.findUnique({ where: { userId: u.id } });
    expect(profile!.profileCompleted).toBe(true);
    expect(profile!.role).toBe('personal_use');

    const expCount = await prisma.userExperience.count({ where: { userId: u.id } });
    expect(expCount).toBe(0);

    const eduCount = await prisma.userEducation.count({ where: { userId: u.id } });
    expect(eduCount).toBe(0);
  });
});