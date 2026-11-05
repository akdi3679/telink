import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { PrismaService, RedisService } from '@telink/core';

const CHECK_TIMEOUT_MS = 2000;

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  liveness() {
    return { status: 'ok', uptimeSec: Math.round(process.uptime()) };
  }

  @Get('ready')
  async readiness(@Res({ passthrough: true }) res: Response) {
    const checks: Record<
      string,
      { ok: boolean; latencyMs?: number; error?: string }
    > = {};

    await this.check(
      'postgres',
      () => this.prisma.$queryRaw`SELECT 1`.then(() => undefined),
      checks,
    );
    await this.check(
      'redis',
      () => this.redis.client.ping().then(() => undefined),
      checks,
    );

    const allOk = Object.values(checks).every((c) => c.ok);
    res.status(allOk ? 200 : 503);
    return { status: allOk ? 'ready' : 'degraded', checks };
  }

  @Get('version')
  version() {
    return {
      version: process.env.APP_VERSION ?? 'dev',
      commit: process.env.GIT_COMMIT ?? 'unknown',
      buildAt: process.env.BUILD_AT ?? new Date().toISOString(),
      node: process.version,
    };
  }

  private async check(
    name: string,
    fn: () => Promise<unknown>,
    out: Record<string, { ok: boolean; latencyMs?: number; error?: string }>,
  ) {
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        fn(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Check timed out after ${CHECK_TIMEOUT_MS}ms`)),
            CHECK_TIMEOUT_MS,
          );
        }),
      ]);
      out[name] = { ok: true, latencyMs: Date.now() - start };
    } catch (e) {
      out[name] = {
        ok: false,
        error: (e as Error).message,
        latencyMs: Date.now() - start,
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}