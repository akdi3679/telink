import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import type { JWK } from 'jose';
import { PrismaService } from '../database/prisma.service';
import { DpopService } from './dpop.service';
import { DPOP_EXEMPT_KEY } from './dpop.decorator';
import { ALLOW_SIGNUP_SCOPE_KEY } from './allow-signup-scope.decorator';
import { SKIP_PROFILE_CHECK_KEY } from './profile-completion.decorator';
import { BusinessException } from '../errors/business.exception';

export interface JwtPayload {
  sub: string;
  phone?: string;
  role?: string;
  profileRole?: string | null;
  profileCompleted?: boolean;
  sessionId?: string;
  deviceId?: string | null;
  scope?: 'access' | 'refresh' | 'signup';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly dpop: DpopService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();
    const auth = req.headers.authorization;

    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    const token = auth.slice('Bearer '.length).trim();
    const allowSignup = this.reflector.getAllAndOverride<boolean>(
      ALLOW_SIGNUP_SCOPE_KEY,
      [context.getHandler(), context.getClass()],
    );

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
      if (payload.scope && payload.scope !== 'access') {
        const ok = allowSignup && payload.scope === 'signup';
        if (!ok) throw new UnauthorizedException('Wrong token type');
      }
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    req.user = payload;

    // ── Profile-completion gate ─────────────────────────────────
    // Fail-closed: a missing claim is treated as incomplete.
    if (payload.scope !== 'signup' && payload.profileCompleted !== true) {
      const skip = this.reflector.getAllAndOverride<boolean>(
        SKIP_PROFILE_CHECK_KEY,
        [context.getHandler(), context.getClass()],
      );
      if (!skip && !isProfileCompletionAllowed(req.path)) {
        throw new BusinessException(
          'PROFILE_INCOMPLETE',
          'Complete your profile to continue',
          403,
        );
      }
    }

    // Signup tokens have no session — nothing to bind.
    if (payload.scope === 'signup') return true;

    // ── SESSION VALIDATION — ALWAYS ─────────────────────────────
    // This runs BEFORE the DPOP_ENFORCED check. Revocation must be
    // real even when DPoP is off: replay detection, password change,
    // "sign out everywhere", and account deletion all revoke sessions.
    if (!payload.sessionId) {
      throw new UnauthorizedException('Token has no session');
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
      select: {
        revokedAt: true,
        expiresAt: true,
        dpopPublicKeyJwk: true,
        user: { select: { status: true } },
      },
    });

    if (!session || session.revokedAt) {
      throw new UnauthorizedException('Session not found or revoked');
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Session expired');
    }
    if (session.user.status !== 'active') {
      throw new UnauthorizedException('Account is not active');
    }

    // ── DPoP ────────────────────────────────────────────────────
    const exempt = this.reflector.getAllAndOverride<boolean>(DPOP_EXEMPT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (exempt) return true;

    const enforced = process.env.DPOP_ENFORCED === 'true';
    if (!enforced) return true;

    const proof = (req.headers['dpop'] as string | undefined) ?? undefined;
    if (!proof) {
      throw new UnauthorizedException('DPoP proof required');
    }

    const expectedJwk = session.dpopPublicKeyJwk as JWK | null;
    if (!expectedJwk) {
      throw new UnauthorizedException('DPoP key not registered for this session');
    }

    const fullUrl = `${req.protocol}://${req.get('host') ?? 'localhost'}${req.originalUrl}`;
    try {
      await this.dpop.verify({
        proofJwt: proof,
        method: req.method,
        url: fullUrl,
        accessToken: token,
        expectedJwk,
      });
    } catch (e) {
      // Log detail server-side; do not hand it to the caller.
      console.warn(`DPoP verification failed: ${(e as Error).message}`);
      throw new UnauthorizedException('DPoP verification failed');
    }

    return true;
  }
}

const PROFILE_INCOMPLETE_ALLOWED_PATHS = [
  '/auth',
  '/health',
  '/metrics',
  '/avatar',
  '/oidc',
  '/bff',
  '/profile/me',
  '/profile/completion',
  '/profile/complete',
  '/profile/job-titles',
  '/profile/roles',
];

function isProfileCompletionAllowed(path: string): boolean {
  return PROFILE_INCOMPLETE_ALLOWED_PATHS.some(
    (p) => path === p || path.startsWith(p + '/'),
  );
}