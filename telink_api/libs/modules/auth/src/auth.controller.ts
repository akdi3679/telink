import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Ip,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import {
  BizErr,
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  SameDeviceGuard,
} from '@telink/core';
import { AuthService, DeviceMetadata } from './auth.service';
import {
  LoginDto,
  SignupCompleteDto,
  SignupSetPasswordDto,
  SignupStartDto,
  SignupVerifyCodeDto,
  SignupVerifyEmailDto,
} from './dto';
import { RequireStepUp, StepUpGuard } from './stepup.guard';

// Route-level @Throttle() decorators override global config. To make tests
// work without hitting rate limits, we use test-aware limits here.
// setup-env.ts runs via Jest setupFiles BEFORE this module loads, so
// NODE_ENV is already 'test' when these decorators evaluate.
// Bypass requires BOTH signals. A stray NODE_ENV=test in a deployed
// environment must never open auth endpoints to unlimited attempts.
// THROTTLE_BYPASS is set only in test/setup-env.ts.
const THROTTLE_BYPASS =
  process.env.NODE_ENV === 'test' && process.env.THROTTLE_BYPASS === 'true';

const authThrottle = (limit: number, ttl = 60_000) =>
  Throttle({ default: { limit: THROTTLE_BYPASS ? 100_000 : limit, ttl } });

  
function resolveClientIp(
  realIp: string | undefined,
  testIp: string | undefined,
): string | null {
  if (process.env.NODE_ENV === 'test' && testIp) return testIp;
  return realIp ?? null;
}

function headerString(
  h: string | string[] | undefined,
): string | null {
  if (typeof h === 'string') return h;
  if (Array.isArray(h) && h.length > 0) return h[0];
  return null;
}

function deviceMetadataFromReq(req: Request): DeviceMetadata {
  const h = req.headers as Record<string, string | string[] | undefined>;
  return {
    deviceId: headerString(h['x-device-id']),
    deviceModel: headerString(h['x-device-model']),
    osName: headerString(h['x-os-name']),
    osVersion: headerString(h['x-os-version']),
    appVersion: headerString(h['x-app-version']),
    deviceName: headerString(h['x-device-name']),
    userAgent: headerString(h['user-agent']),
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // ── Signup (new 4-step flow) ──────────────────────────────

  @Post('signup/start')
  @authThrottle(3)
  @HttpCode(201)
  signupStart(
    @Body() dto: SignupStartDto,
    @Ip() ip: string,
    @Headers('x-test-ip') testIp: string | undefined,
    @Req() req: Request,
  ) {
    return this.auth.signupStart(
      dto.phone,
      dto.email,
      dto.challengeId,
      dto.solution,
      {
        ...deviceMetadataFromReq(req),
        ip: resolveClientIp(ip, testIp),
      },
    );
  }

  @Post('signup/verify-code')
 @authThrottle(10)
  @HttpCode(201)
  signupVerifyCode(
    @Body() dto: SignupVerifyCodeDto,
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    return this.auth.signupVerifyCode(dto.signupId, dto.code, {
      ...deviceMetadataFromReq(req),
      ip: ip ?? null,
    });
  }

  @Post('signup/set-password')
 @authThrottle(5)
  @HttpCode(201)
  signupSetPassword(
    @Body() dto: SignupSetPasswordDto,
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    return this.auth.signupSetPassword(dto.signupToken, dto.password, {
      ...deviceMetadataFromReq(req),
      ip: ip ?? null,
    });
  }

  @Post('signup/resend-code')
 @authThrottle(3)
  @HttpCode(200)
  signupResendCode(
    @Body() body: { signupId: string },
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    if (!body?.signupId) {
      throw BizErr.BadRequest('signupId is required');
    }
    return this.auth.signupResendCode(body.signupId, {
      ...deviceMetadataFromReq(req),
      ip: ip ?? null,
    });
  }

  // ── Signup (legacy — kept for backward compat) ────────────

  @Post('signup/verify-email')
 @authThrottle(10)
  @HttpCode(201)
  signupVerifyEmail(@Body() dto: SignupVerifyEmailDto) {
    return this.auth.signupVerifyEmail(dto.signupId, dto.code);
  }

  @Post('signup/complete')
@authThrottle(5)
  @HttpCode(201)
  signupComplete(@Body() dto: SignupCompleteDto) {
    return this.auth.signupComplete(dto);
  }

  // ── Login / refresh ───────────────────────────────────────

  @Post('login')
 @authThrottle(5)
  @HttpCode(200)
  login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('x-test-ip') testIp: string | undefined,
    @Req() req: Request,
  ) {
    return this.auth.login(dto.identifier, dto.password, {
      ...deviceMetadataFromReq(req),
      ip: resolveClientIp(ip, testIp),
    });
  }

  @Post('refresh')
  @authThrottle(10)
  @HttpCode(200)
  async refresh(
    @Body() body: { refreshToken: string },
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    if (!body?.refreshToken) {
      throw BizErr.BadRequest('refreshToken is required');
    }
    try {
      return await this.auth.refresh(body.refreshToken, {
        ...deviceMetadataFromReq(req),
        ip: ip ?? null,
      });
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'replay_detected') {
        throw BizErr.Unauthorized(
          'Session revoked: refresh token replay detected',
        );
      }
      if (msg === 'invalid_token') {
        throw BizErr.Unauthorized('Invalid refresh token');
      }
      if (msg === 'session_revoked') {
        throw BizErr.Unauthorized('Session has been revoked');
      }
      if (msg === 'token_expired') {
        throw BizErr.Unauthorized('Refresh token expired');
      }
      throw e;
    }
  }

  // ── Session ───────────────────────────────────────────────

  @Post('password/change')
  @authThrottle(5)
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, SameDeviceGuard)
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    if (!body?.currentPassword || !body?.newPassword) {
      throw BizErr.BadRequest('currentPassword and newPassword required');
    }
       // Password strength is enforced in AuthService.assertPasswordStrong
    // so signup and change can never diverge.
    return this.auth.changePassword(
      user.sub,
      body.currentPassword,
      body.newPassword,
    );
  }

  @Delete('account')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, SameDeviceGuard, StepUpGuard)
  @RequireStepUp()
  async deleteAccount(@CurrentUser() user: JwtPayload) {
    await this.auth.deleteAccount(user.sub);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: JwtPayload) {
    return this.auth.getMe(user.sub);
  }
}