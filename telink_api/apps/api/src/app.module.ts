import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import {
  AllExceptionsFilter,
  CoreConfigModule,
  PrismaModule,
  RedisModule,
  EmailModule,
  SecurityModule,
  GeoModule,
  MetricsModule,
} from '@telink/core';
import { AuthModule } from '@telink/modules/auth';
import { UsersModule } from '@telink/modules/users';
import { NetworkModule } from '@telink/modules/network';
import { OidcModule } from '@telink/modules/oidc';
import { BffModule } from '@telink/modules/bff';

import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true }),

       // Single production config. Route-level @Throttle() overrides these
    // named limits. Test suites that make many sequential auth calls
    // disable the guard per-suite via overrideGuard(ThrottlerGuard) —
    // NOT by weakening this config, which route overrides would ignore.
        // Production-only config. Route-level @Throttle() decorators override
    // these limits per-endpoint. Test mode is handled in each controller
    // via the authThrottle() helper, not here.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => [
        { name: 'default', ttl: 60_000, limit: 100 },
        { name: 'short', ttl: 1000, limit: 10 },
        { name: 'medium', ttl: 60_000, limit: 60 },
      ],
    }),
    CoreConfigModule,
    PrismaModule,
    RedisModule,
    EmailModule,
    SecurityModule,
    GeoModule,
    MetricsModule,
    AuthModule,
    UsersModule,
    NetworkModule,
    OidcModule,
    BffModule,

    HealthModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}