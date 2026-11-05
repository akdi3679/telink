import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthService } from '@telink/modules/auth';
import { OidcService } from '@telink/modules/oidc';
import { PkceService } from './pkce.service';
import { BizErr, PrismaService } from '@telink/core';

@Injectable()
export class BffAuthService {
  private readonly logger = new Logger(BffAuthService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly pkce: PkceService,
    private readonly oidc: OidcService,
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async begin(): Promise<{ authUrl: string; state: string }> {
    const clientId = 'telink-bff';
    const { state, codeChallenge } = await this.pkce.begin();
    const issuer =
      this.config.get<string>('OIDC_ISSUER') ?? 'http://localhost:3000/oidc';
    const redirectUri =
      this.config.get<string>('OIDC_BFF_REDIRECT_URI') ??
      'http://localhost:3000/bff/auth/callback';

    const url = new URL(issuer + '/auth');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');

    return { authUrl: url.toString(), state };
  }

  async getInteractionContext(
    req: Request,
    res: Response,
  ): Promise<{ kind: 'login' | 'consent-done' }> {
    const provider = this.oidc.getProvider();
    const details = await (provider as any).interactionDetails(req, res);

    if (details.prompt.name === 'login') {
      return { kind: 'login' };
    }

    if (details.prompt.name === 'consent') {
      this.logger.warn('CONSENT prompt reached (fallback) - auto-approving');
      await (provider as any).interactionFinished(
        req,
        res,
        { consent: { rejectedScopes: [], rejectedClaims: [] } },
        { mergeWithLastSubmission: true },
      );
      if (!(res as any).headersSent) {
        (res as any).redirect(303, '/oidc/auth');
      }
      return { kind: 'consent-done' };
    }

    throw BizErr.BadRequest(
      'Unsupported prompt: ' + details.prompt.name + '. Only login and consent are supported.',
    );
  }

  async finishInteraction(
    uid: string,
    identifier: string,
    password: string,
    req: Request,
    res: Response,
  ): Promise<void> {
    const loginResult = await this.auth.login(identifier, password, {
      userAgent: (req.headers['user-agent'] as string) ?? null,
      deviceId: (req.headers['x-device-id'] as string) ?? null,
      ip: req.ip ?? null,
    });
    const userId = loginResult.user.id;

    const provider = this.oidc.getProvider();

    await (provider as any).interactionFinished(
      req,
      res,
      { login: { accountId: userId, remember: false } },
      { mergeWithLastSubmission: false },
    );

    this.logger.log(
      'BFF interaction finished (login) for ' + userId.slice(0, 8) + '...',
    );
  }

  async completeCallback(
    code: string,
    state: string,
    ctx: { ip?: string | null; userAgent?: string | null; deviceId?: string | null },
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    user: unknown;
    profile: unknown;
  }> {
    const codeVerifier = await this.pkce.consume(state);
    if (!codeVerifier) {
      throw BizErr.BadRequest('Invalid or expired state (PKCE verify failed)');
    }

    const issuer =
      this.config.get<string>('OIDC_ISSUER') ?? 'http://localhost:3000/oidc';
    const redirectUri =
      this.config.get<string>('OIDC_BFF_REDIRECT_URI') ??
      'http://localhost:3000/bff/auth/callback';
    const clientSecret =
      this.config.get<string>('OIDC_BFF_SECRET') ??
      'dev-only-bff-secret-change-me';

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: 'telink-bff',
      client_secret: clientSecret,
      code_verifier: codeVerifier,
    });

    const res = await fetch(issuer + '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error('Token exchange failed (' + res.status + '): ' + text);
      throw BizErr.Unauthorized(
        'Token exchange failed: ' + text.slice(0, 200),
      );
    }

    const tokenData = (await res.json()) as {
      id_token: string;
      access_token: string;
      token_type: string;
      expires_in: number;
    };

    const parts = tokenData.id_token.split('.');
    if (parts.length !== 3) {
      throw BizErr.Unauthorized('Malformed id_token');
    }
    const idPayload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf-8'),
    );
    const userId = idPayload.sub as string;
    if (!userId) throw BizErr.Unauthorized('id_token missing sub');

    const issued = await this.auth.issueTokensForUser(userId, {
      deviceId: ctx.deviceId ?? null,
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
    });

    try {
      await this.prisma.session.update({
        where: { id: issued.sessionId },
        data: { oidcSub: userId },
      });
    } catch (e) {
      this.logger.warn('Setting session.oidcSub failed: ' + (e as Error).message);
    }

    this.logger.log(
      'BFF token exchange complete for ' +
        userId.slice(0, 8) +
        '... (session ' +
        issued.sessionId.slice(0, 8) +
        '...)',
    );

    return issued;
  }
}