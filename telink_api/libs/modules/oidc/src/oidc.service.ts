/**
 * OidcService - owns the oidc-provider instance.
 *
 * Provider state is stored in Postgres via OidcPrismaAdapter.
 * Signing keys come from SigningKeyService (RS256, stored in DB).
 * Created once at boot, mounted at /oidc by the controller.
 */
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Provider from '@replit/oidc-provider';
import { PrismaService } from '@telink/core';
import { OidcPrismaAdapter } from './oidc-prisma.adapter';
import { SigningKeyService } from './signing-key.service';

@Injectable()
export class OidcService implements OnModuleDestroy {
  private readonly logger = new Logger(OidcService.name);
  private readonly provider: Provider;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly signingKeys: SigningKeyService,
  ) {
    const issuer =
      this.config.get<string>('OIDC_ISSUER') ??
      `${this.config.get<string>('APP_URL') ?? 'http://localhost:3000'}/oidc`;

    const bffRedirect =
      this.config.get<string>('OIDC_BFF_REDIRECT_URI') ??
      `${this.config.get<string>('APP_URL') ?? 'http://localhost:3000'}/bff/auth/callback`;

        this.provider = new Provider(issuer, {
      adapter: (name: string) => new OidcPrismaAdapter(this.prisma, name),
      jwks: this.signingKeys.getJwks(),
      // Custom interaction URL — routes login/consent through our BFF
      // controller which verifies credentials via AuthService.login().
      // devInteractions is DISABLED to prevent passwordless login via
      // oidc-provider's built-in dev UI.
      interactions: {
        url: (_ctx: unknown, interaction: { uid: string }): string => {
          const appUrl =
            this.config.get<string>('APP_URL') ?? 'http://localhost:3000';
          return `${appUrl}/bff/auth/interact/${interaction.uid}`;
        },
      },
      findAccount: async (
        _ctx: unknown,
        id: string,
      ): Promise<
        | {
            accountId: string;
            claims: () => Promise<Record<string, unknown>>;
          }
        | undefined
      > => {
        // Support three identifier formats:
        // - email: e.g. user@example.com (devInteractions default)
        // - UUID: our BFF handler passes userId
        // - phone: E.164 (future)
        const isEmail = id.includes('@');
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
        const where = isEmail
          ? { email: id }
          : isUuid
            ? { id }
            : { phone: id };

        const user = await this.prisma.user.findUnique({
          where,
          include: { profile: true },
        });
        if (!user) return undefined;

        return {
          // Echo back what was given so the session's accountId stays consistent.
          accountId: id,
          claims: async () => ({
            // sub is the real UUID, stable across identifier formats.
            sub: user.id,
            email: user.email,
            email_verified: user.emailVerified,
            name: user.profile
              ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
              : undefined,
            given_name: user.profile?.firstName,
            family_name: user.profile?.lastName,
          }),
        };
      },
      extraClientMetadata: {
        properties: ['consent_required'],
      },
      clients: [
        {
          client_id: 'telink-bff',
          client_secret:
            this.config.get<string>('OIDC_BFF_SECRET') ??
            'dev-only-bff-secret-change-me',
          redirect_uris: [bffRedirect],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          token_endpoint_auth_method: 'client_secret_post',
          // Full scope list this client is allowed to request.
          scope: 'openid email profile offline_access',
          // First-party BFF: skip the consent UI. Trusted client — user
          // is authorizing OUR app, not a third party, so consent is
          // implicit. Without this, oidc-provider requires an interactive
          // scope-review and each auto-approve creates a new interaction.
          consent_required: false,
        },
      ],
      pkce: { required: () => true },
            features: {
        devInteractions: { enabled: false },
        introspection: { enabled: true },
        revocation: { enabled: true },
      },
      claims: {
        openid: ['sub'],
        email: ['email', 'email_verified'],
        profile: ['name', 'given_name', 'family_name'],
      },
      cookies: {
        keys: [
          this.config.get<string>('JWT_SECRET') ?? 'dev-only-cookie-key',
        ],
        // Dev-safe: explicit sameSite + no Secure flag (http localhost).
        // Do NOT flip `secure: true` here until the app is on HTTPS.
        long: {
          signed: true,
          sameSite: 'lax',
          secure: false,
        },
        short: {
          signed: true,
          sameSite: 'lax',
          secure: false,
        },
      },
      ttl: {
        AccessToken: 15 * 60,
        RefreshToken: 30 * 24 * 60 * 60,
        IdToken: 15 * 60,
        AuthorizationCode: 60,
        Interaction: 60 * 60,       // 1 hour
        Session: 14 * 24 * 60 * 60, // 14 days
      },
      scopes: ['openid', 'email', 'profile', 'offline_access'],
    });

    this.provider.on('authorization.error', (_ctx: unknown, err: unknown) => {
      const e = err as Error;
      this.logger.error(
        'OIDC authorization error: ' + (e?.message ?? String(err)),
        e?.stack,
      );
    });

    this.provider.on('server_error', (_ctx: unknown, err: unknown) => {
      const message =
        err instanceof Error ? err.stack ?? err.message : String(err);
      this.logger.error('OIDC server error', message);
    });
  }

  getProvider(): Provider {
    return this.provider;
  }

  async interactionDetails(req: unknown, res: unknown): Promise<{
    prompt: { name: string; details?: unknown };
    session?: { accountId?: string };
  }> {
    return (this.provider as any).interactionDetails(
      req as never,
      res as never,
    ) as never;
  }

  async interactionFinished(
    req: unknown,
    res: unknown,
    result: unknown,
    options?: unknown,
  ): Promise<void> {
    await (this.provider as any).interactionFinished(
      req as never,
      res as never,
      result as never,
      options as never,
    );
  }

  get callback() {
    return this.provider.callback();
  }

  async onModuleDestroy() {
    // oidc-provider has no explicit teardown
  }
}