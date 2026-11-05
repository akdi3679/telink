import { Module } from '@nestjs/common';
import { AuthModule } from '@telink/modules/auth';
import { OidcModule } from '@telink/modules/oidc';
import { BffController } from './bff.controller';
import { BffService } from './bff.service';
import { BffAuthController } from './auth/bff-auth.controller';
import { BffAuthService } from './auth/bff-auth.service';
import { PkceService } from './auth/pkce.service';
import { BffEnabledGuard } from './guards/bff-enabled.guard';

@Module({
  imports: [AuthModule, OidcModule],
  controllers: [BffController, BffAuthController],
  providers: [BffService, BffAuthService, PkceService, BffEnabledGuard],
  exports: [BffService, BffAuthService],
})
export class BffModule {}
