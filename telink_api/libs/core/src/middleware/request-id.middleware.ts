import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

/**
 * RequestIdMiddleware - generates or propagates a request ID.
 *
 * - If the client sends `x-request-id`, use it (so logs correlate across services).
 * - Otherwise generate a new UUID.
 * - Always echo it back in the response `x-request-id` header.
 * - Attach to req.requestId for logging (Pino reads it via customProps).
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.headers['x-request-id'];
    const candidate =
      typeof incoming === 'string' && incoming.length > 0 && incoming.length <= 128
        ? incoming
        : randomUUID();
    req.requestId = candidate;
    res.setHeader('x-request-id', candidate);
    next();
  }
}