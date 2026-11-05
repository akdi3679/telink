import { Request, Response, NextFunction } from 'express';
import { MetricsService } from './metrics.service';

const SKIP_PREFIXES = ['/metrics', '/health'];

/**
 * Collapse dynamic path segments so the metric cardinality stays bounded.
 * `/users/8b78a0b8-...-...` → `/users/:id`
 * `/posts/42/comments`       → `/posts/:n/comments`
 */
function normalizeRoute(path: string): string {
  return path
    .replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      ':id',
    )
    .replace(/\/\d+/g, '/:n');
}

export function createMetricsMiddleware(metrics: MetricsService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Tests skip tracking — keeps unit tests clean.
    if (process.env.NODE_ENV === 'test') return next();

    const rawPath = (req.path ?? req.url ?? '').split('?')[0];
    if (SKIP_PREFIXES.some((p) => rawPath === p || rawPath.startsWith(p + '/'))) {
      return next();
    }

    const method = req.method ?? 'UNKNOWN';
    const start = Date.now();
    metrics.httpRequestsInFlight.inc();

    let recorded = false;
    const record = (status: number): void => {
      if (recorded) return;
      recorded = true;
      const duration = (Date.now() - start) / 1000;
      // Prefer the router-matched pattern (already normalized by Nest).
      // Falls back to the collapsed raw path.
      const route =
        (req as { route?: { path?: string } }).route?.path ??
        normalizeRoute(rawPath);
      metrics.httpRequestsTotal.labels(method, route, String(status)).inc();
      metrics.httpRequestDuration.labels(method, route).observe(duration);
      metrics.httpRequestsInFlight.dec();
    };

    res.on('finish', () => record(res.statusCode ?? 200));
    res.on('close', () => record(res.statusCode ?? 499));

    next();
  };
}