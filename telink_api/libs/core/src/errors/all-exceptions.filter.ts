import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BusinessException } from './business.exception';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const requestId = (request as { requestId?: string }).requestId;

    const { status, body } = this.normalize(exception, request, requestId);

    const logMsg = `[${requestId ?? '-'}] ${request.method} ${request.url} → ${status}: ${body.message}`;
    if (status >= 500) {
      this.logger.error(logMsg, (exception as Error)?.stack);
    } else {
      this.logger.warn(logMsg);
    }

    response.status(status).json(body);
  }

  private normalize(
    exception: unknown,
    request: { url?: string },
    requestId: string | undefined,
  ): { status: number; body: Record<string, unknown> } {
    const base = { path: request?.url, requestId };

    if (exception instanceof BusinessException) {
      return {
        status: exception.getStatus(),
        body: {
          ...base,
          code: exception.code,
          message: exception.message,
          details: exception.details,
        },
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const payload =
        typeof res === 'string' ? { message: res } : (res as Record<string, unknown>);
      return {
        status,
        body: {
          ...base,
          code: this.codeForStatus(status),
          message: (payload['message'] as string) ?? exception.message,
        },
      };
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        body: {
          ...base,
          code: 'DB_UNAVAILABLE',
          message: 'Database is not available. Please retry in a moment.',
        },
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return {
          status: HttpStatus.CONFLICT,
          body: {
            ...base,
            code: 'UNIQUE_VIOLATION',
            message: 'A record with this value already exists',
          },
        };
      }
      if (exception.code === 'P2025') {
        return {
          status: HttpStatus.NOT_FOUND,
          body: {
            ...base,
            code: 'NOT_FOUND',
            message: 'Record not found',
          },
        };
      }
      if (exception.code.startsWith('P1') || exception.code === 'P2024') {
        return {
          status: HttpStatus.SERVICE_UNAVAILABLE,
          body: {
            ...base,
            code: 'DB_CONNECTION_ERROR',
            message: 'Database connection problem. Please retry in a moment.',
            details: { prismaCode: exception.code },
          },
        };
      }
    }

    if (exception instanceof Prisma.PrismaClientUnknownRequestError) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        body: {
          ...base,
          code: 'DB_ERROR',
          message: 'Database error. Please retry in a moment.',
        },
      };
    }

    const errMsg = (exception as Error)?.message ?? '';
    if (errMsg.includes('Prisma query timeout')) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        body: {
          ...base,
          code: 'DB_TIMEOUT',
          message: 'Database query timed out. Please retry in a moment.',
        },
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        ...base,
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    };
  }

  private codeForStatus(status: number): string {
    switch (status) {
      case 400: return 'BAD_REQUEST';
      case 401: return 'UNAUTHORIZED';
      case 403: return 'FORBIDDEN';
      case 404: return 'NOT_FOUND';
      case 409: return 'CONFLICT';
      case 422: return 'VALIDATION_ERROR';
      case 429: return 'RATE_LIMITED';
      case 500: return 'INTERNAL_ERROR';
      case 503: return 'SERVICE_UNAVAILABLE';
      default: return 'ERROR';
    }
  }
}