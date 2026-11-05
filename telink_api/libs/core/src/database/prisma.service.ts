import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private connected = false;

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'warn' },
        { emit: 'event', level: 'error' },
      ],
    });
    this.installQueryTimeout();
  }

  private installQueryTimeout(): void {
    // Disabled in tests: mock PrismaService, or fast in-memory DB, no pooler.
    if (process.env.NODE_ENV === 'test') return;

    // Disable explicitly with PRISMA_QUERY_TIMEOUT_MS=0
    const raw = process.env.PRISMA_QUERY_TIMEOUT_MS ?? '60000';
    const timeoutMs = parseInt(raw, 10);
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return;

    this.$use(async (params, next) => {
      const start = Date.now();
      const queryLabel = `${params.model ?? 'raw'}.${params.action}`;

      // Attach a noop catch so a late DB failure does not surface as an
      // unhandled rejection once the timeout branch already fired.
      const dbPromise = next(params);
      dbPromise.catch(() => {});

      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(
              `Prisma query timeout after ${timeoutMs}ms on ${queryLabel}`,
            ),
          );
        }, timeoutMs);
      });

      try {
        const result = await Promise.race([dbPromise, timeoutPromise]);
        const duration = Date.now() - start;
        if (duration > 1000) {
          this.logger.warn(`Slow query: ${queryLabel} took ${duration}ms`);
        }
        return result;
      } finally {
        if (timer) clearTimeout(timer);
      }
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.connected = true;
      this.logger.log('Prisma connected');
    } catch (e) {
      this.connected = false;
      this.logger.warn(`Prisma not connected: ${(e as Error).message}`);
      this.logger.warn(
        'API will start anyway. DB-backed routes will fail until a database is reachable.',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connected) {
      await this.$disconnect();
    }
  }
}