import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import {
  MetricsService,
  RequestIdMiddleware,
  createMetricsMiddleware,
  loadShedding,
  markShuttingDown,
} from '@telink/core';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
    bodyParser: false,
  });

  // Trust the first proxy (Caddy / Cloudflare / reverse proxy).
  const expressApp = app.getHttpAdapter().getInstance();
  if (typeof expressApp.set === 'function') {
    expressApp.set('trust proxy', 1);
  }

  app.use(helmet());

  // Request ID first, so every downstream middleware / log includes it.
  const requestIdMiddleware = new RequestIdMiddleware();
  app.use((req: Request, res: Response, next: NextFunction) =>
    requestIdMiddleware.use(req, res, next),
  );

  // Metrics — records request count + latency before any rejection.
  const metricsService = app.get(MetricsService);
  app.use(createMetricsMiddleware(metricsService));

  // Load shedding before body parser — reject early without reading body.
  app.use(loadShedding);

  // Explicit body limits (JSON + urlencoded). Multipart handled by Multer.
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

   const corsOrigins = process.env.APP_CORS_ORIGINS?.split(',').map((s) => s.trim());
  if (!corsOrigins || corsOrigins.length === 0) {
    throw new Error('APP_CORS_ORIGINS must be set (comma-separated list)');
  }
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableShutdownHooks();

  // Graceful drain: on SIGTERM/SIGINT, flip the flag so new requests get
  // 503 while existing ones finish.
  const shutdown = (sig: string): void => {
    logger.log(`${sig} received — draining...`);
    markShuttingDown();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  const port = parseInt(process.env.APP_PORT ?? '3000', 10);
  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 API listening on http://0.0.0.0:${port}`);
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('Bootstrap failed:', e);
  process.exit(1);
});