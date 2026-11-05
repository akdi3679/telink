import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type OidcMode = 'legacy' | 'bff' | 'both';

@Injectable()
export class BffService {
  constructor(private readonly config: ConfigService) {}

  mode(): OidcMode {
    const raw = (this.config.get<string>('OIDC_MODE') ?? 'legacy').toLowerCase();
    if (raw === 'bff' || raw === 'both') return raw as OidcMode;
    return 'legacy';
  }

  isEnabled(): boolean {
    return this.mode() !== 'legacy';
  }

  status() {
    return {
      mode: this.mode(),
      bffEnabled: this.isEnabled(),
      issuer:
        this.config.get<string>('OIDC_ISSUER') ??
        `${this.config.get<string>('APP_URL') ?? 'http://localhost:3000'}/oidc`,
    };
  }
}
