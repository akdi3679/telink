import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionsController } from './sessions.controller';
import { PasskeyController } from './passkey.controller';
import { PasskeyService } from './passkey.service';
import { LockoutService } from './lockout.service';
import { DpopController } from './dpop.controller';
import { RecoveryController } from './recovery.controller';
import { RecoveryService } from './recovery.service';
import { StepUpController } from './stepup.controller';
import { StepUpService } from './stepup.service';
import { SignupChallengeService } from './signup-challenge.service';
import { SignupChallengeController } from './signup-challenge.controller';
import { StepUpGuard } from './stepup.guard';
import { LoginHistoryController } from './login-history.controller';
import { PlayIntegrityController } from './play-integrity.controller';
import { PlayIntegrityService } from '@telink/core';

@Module({
  controllers: [SignupChallengeController, 
    AuthController,
    SessionsController,
    PasskeyController,
    DpopController,
    RecoveryController,
    StepUpController,
    LoginHistoryController,
    PlayIntegrityController,
  ],
  providers: [SignupChallengeService, 
    AuthService,
    LockoutService,
    PasskeyService,
    RecoveryService,
    StepUpService,
    StepUpGuard,
    PlayIntegrityService,
  ],
  exports: [
    AuthService,
    PasskeyService,
    RecoveryService,
    StepUpService,
    StepUpGuard,
  ],
})
export class AuthModule {}