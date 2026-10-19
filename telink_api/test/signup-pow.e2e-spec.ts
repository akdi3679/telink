import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { createHash } from 'crypto';
import { AppModule } from '../apps/api/src/app.module';

jest.setTimeout(300000);

const rand = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');

function hasLeadingZeroBits(buf: Buffer, bits: number): boolean {
  const fullBytes = Math.floor(bits / 8);
  const remainingBits = bits % 8;
  for (let i = 0; i < fullBytes; i++) if (buf[i] !== 0) return false;
  if (remainingBits > 0) {
    const mask = (0xff << (8 - remainingBits)) & 0xff;
    if ((buf[fullBytes] & mask) !== 0) return false;
  }
  return true;
}

function solve(challenge: string, difficulty: number): string {
  for (let n = 0; n < 10_000_000; n++) {
    const hash = createHash('sha256').update(`${challenge}:${n}`).digest();
    if (hasLeadingZeroBits(hash, difficulty)) return String(n);
  }
  throw new Error('could not solve within 10M tries');
}

describe('Signup PoW (e2e)', () => {
  let app: INestApplication;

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
  });

  afterAll(async () => {
    if (app) await app.close();
    process.env.POW_ENFORCED = 'false';
  });

  it('GET /auth/signup/challenge -> 200 with shape', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/signup/challenge')
      .expect(200);
    expect(res.body.challengeId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(res.body.challenge).toMatch(/^[0-9a-f]{64}$/);
    expect(typeof res.body.difficulty).toBe('number');
    expect(res.body.difficulty).toBeGreaterThan(10);
  });

  it('POW_ENFORCED=false: /auth/signup/start works without PoW', async () => {
    process.env.POW_ENFORCED = 'false';
    const phone = '+21693' + rand();
    const email = `pow-skip-${rand()}@example.com`;
    const res = await request(app.getHttpServer())
      .post('/auth/signup/start')
      .send({ phone, email });
    expect(res.status).toBe(201);
  });

  it('POW_ENFORCED=true: /auth/signup/start without PoW -> 400', async () => {
    process.env.POW_ENFORCED = 'true';
    try {
      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({ phone: '+21693' + rand(), email: `pow-no-${rand()}@example.com` });
      expect(res.status).toBe(400);
      expect(String(res.body.message)).toMatch(/proof-of-work/i);
    } finally {
      process.env.POW_ENFORCED = 'false';
    }
  });

  it('POW_ENFORCED=true: /auth/signup/start with valid PoW -> 201', async () => {
    process.env.POW_ENFORCED = 'true';
    try {
      const ch = await request(app.getHttpServer())
        .get('/auth/signup/challenge')
        .expect(200);
      const solution = solve(ch.body.challenge, ch.body.difficulty);
      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({
          phone: '+21692' + rand(),
          email: `pow-ok-${rand()}@example.com`,
          challengeId: ch.body.challengeId,
          solution,
        });
      expect(res.status).toBe(201);
      expect(res.body.signupId).toBeDefined();
    } finally {
      process.env.POW_ENFORCED = 'false';
    }
  });

  it('POW_ENFORCED=true: wrong solution -> 400', async () => {
    process.env.POW_ENFORCED = 'true';
    try {
      const ch = await request(app.getHttpServer())
        .get('/auth/signup/challenge')
        .expect(200);
      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({
          phone: '+21691' + rand(),
          email: `pow-wrong-${rand()}@example.com`,
          challengeId: ch.body.challengeId,
          solution: '1',
        });
      expect(res.status).toBe(400);
      expect(String(res.body.message)).toMatch(/proof-of-work/i);
    } finally {
      process.env.POW_ENFORCED = 'false';
    }
  });

  it('POW_ENFORCED=true: reused challenge -> 400', async () => {
    process.env.POW_ENFORCED = 'true';
    try {
      const ch = await request(app.getHttpServer())
        .get('/auth/signup/challenge')
        .expect(200);
      const solution = solve(ch.body.challenge, ch.body.difficulty);

      await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({
          phone: '+21690' + rand(),
          email: `pow-reuse1-${rand()}@example.com`,
          challengeId: ch.body.challengeId,
          solution,
        })
        .expect(201);

      const res = await request(app.getHttpServer())
        .post('/auth/signup/start')
        .send({
          phone: '+21690' + rand(),
          email: `pow-reuse2-${rand()}@example.com`,
          challengeId: ch.body.challengeId,
          solution,
        });
      expect(res.status).toBe(400);
      expect(String(res.body.message)).toMatch(/already_used|expired/i);
    } finally {
      process.env.POW_ENFORCED = 'false';
    }
  });
});