import { Request, Response, NextFunction } from 'express';

//  Load shedding + graceful drain 
// Two protections:
// 1. When in-flight requests exceed MAX_ACTIVE, reject new ones with 503
//    so the server doesn't collapse under load.
// 2. When SIGTERM fires, mark `shuttingDown = true` so new requests get
//    503 immediately (client retries elsewhere) while existing ones finish.
//
// Health checks are always allowed through - otherwise the load
// balancer thinks the server is dead during drain.
const MAX_ACTIVE = parseInt(process.env.MAX_ACTIVE_REQUESTS ?? '500', 10);
const HEALTH_PREFIXES = ['/health'];

let active = 0;
let shuttingDown = false;

export function markShuttingDown(): void {
  shuttingDown = true;
}

export function loadShedding(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Tests never hit the limit.
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  // Health checks always pass - the LB must be able to see us.
  if (HEALTH_PREFIXES.some((p) => req.path.startsWith(p))) {
    return next();
  }

  if (shuttingDown) {
    res.status(503).json({
      code: 'SHUTTING_DOWN',
      message: 'Server is restarting. Retry in a few seconds.',
      requestId: (req as { requestId?: string }).requestId,
    });
    return;
  }

  if (active >= MAX_ACTIVE) {
    res.status(503).json({
      code: 'OVERLOADED',
      message: 'Server is busy. Retry in a few seconds.',
      requestId: (req as { requestId?: string }).requestId,
    });
    return;
  }

  active++;
  let done = false;
  const dec = () => {
    if (!done) {
      done = true;
      active--;
    }
  };
  res.on('finish', dec);
  res.on('close', dec);
  next();
}