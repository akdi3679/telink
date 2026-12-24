import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { PrismaService } from '../database/prisma.service';

export interface SecurityEventInput {
  userId: string | null;
  sessionId?: string | null;
  action: string;
  deviceId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  geoCity?: string | null;
  geoCountry?: string | null;
  details?: Record<string, unknown>;
}

/** Fields covered by the HMAC. Shared by writer and verifier. */
export interface SignatureFields {
  userId: string | null;
  sessionId?: string | null;
  action: string;
  deviceId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  geoCity?: string | null;
  geoCountry?: string | null;
  details?: unknown;
  createdAt: Date;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(src).sort()) out[k] = sortKeys(src[k]);
    return out;
  }
  return value;
}

/**
 * Postgres `jsonb` does not preserve object key order. Signing the
 * insertion-order JSON and verifying the read-back JSON produces
 * different strings. Canonical (recursively key-sorted) JSON makes
 * both sides agree.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value ?? {}));
}

/**
 * THE signing scheme. Both the writer and the verifier call this,
 * so they can never drift apart.
 */
export function computeSecurityEventSignature(
  f: SignatureFields,
  secret: string,
): string {
  return createHmac('sha256', secret)
    .update(
      [
        f.userId,
        f.sessionId,
        f.action,
        f.deviceId,
        f.ip,
        f.userAgent,
        f.geoCity,
        f.geoCountry,
        canonicalJson(f.details),
        f.createdAt.toISOString(),
      ]
        .map((p) => p ?? '')
        .join('|'),
    )
    .digest('hex');
}

@Injectable()
export class SecurityEventWriter {
  private readonly logger = new Logger(SecurityEventWriter.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get secret(): string {
    const s =
      this.config.get<string>('AUDIT_SIGNING_KEY') ??
      this.config.get<string>('JWT_SECRET');
    if (!s) {
      throw new Error('AUDIT_SIGNING_KEY or JWT_SECRET must be configured');
    }
    return s;
  }

  async write(input: SecurityEventInput): Promise<void> {
    const createdAt = new Date();

    const signature = computeSecurityEventSignature(
      { ...input, createdAt },
      this.secret,
    );

    try {
      await this.prisma.securityEvent.create({
        data: {
          userId: input.userId,
          sessionId: input.sessionId ?? null,
          action: input.action,
          deviceId: input.deviceId ?? null,
          ip: input.ip ?? null,
          userAgent: input.userAgent ?? null,
          geoCity: input.geoCity ?? null,
          geoCountry: input.geoCountry ?? null,
          details: (input.details ?? {}) as object,
          signature,
          createdAt,
        },
      });
    } catch (e) {
      this.logger.error(`security event write failed: ${(e as Error).message}`);
    }
  }
}