import {
  Body,
  Controller,
  Get,
  HttpCode,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { ProfileSingleService } from './profile-single.service';
import {
  UpdateCallSmsPrefsDto,
  UpdateMedicalDto,
  UpdateNotificationPrefsDto,
  UpdatePrivacyPrefsDto,
} from './dto/profile';
import { StepUpGuard, RequireStepUp } from '@telink/modules/auth';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileSingleController {
  constructor(private readonly single: ProfileSingleService) {}

  // ---------------------------------------------------------------------------
  // Medical Ã¢â‚¬â€ step-up gated. Only the account owner can read/write.
  // ---------------------------------------------------------------------------
  @Get('medical')
  @UseGuards(StepUpGuard)
  @RequireStepUp()
  getMedical(@CurrentUser() user: JwtPayload) {
    return this.single.getMedical(user.sub);
  }

  @Put('medical')
  @HttpCode(200)
  @UseGuards(StepUpGuard)
  @RequireStepUp()
  upsertMedical(@CurrentUser() user: JwtPayload, @Body() dto: UpdateMedicalDto) {
    return this.single.upsertMedical(user.sub, dto);
  }

  // ---------------------------------------------------------------------------
  // Earnings
  // ---------------------------------------------------------------------------
  // ---------------------------------------------------------------------------
  // Call & SMS preferences
  // ---------------------------------------------------------------------------
  @Get('preferences/call-sms')
  getCallSms(@CurrentUser() user: JwtPayload) {
    return this.single.getCallSmsPrefs(user.sub);
  }

  @Put('preferences/call-sms')
  @HttpCode(200)
  upsertCallSms(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateCallSmsPrefsDto,
  ) {
    return this.single.upsertCallSmsPrefs(user.sub, dto);
  }

  // ---------------------------------------------------------------------------
  // Privacy preferences
  // ---------------------------------------------------------------------------
  @Get('preferences/privacy')
  getPrivacy(@CurrentUser() user: JwtPayload) {
    return this.single.getPrivacyPrefs(user.sub);
  }

  @Put('preferences/privacy')
  @HttpCode(200)
  upsertPrivacy(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdatePrivacyPrefsDto,
  ) {
    return this.single.upsertPrivacyPrefs(user.sub, dto);
  }

  // ---------------------------------------------------------------------------
  // Notification preferences
  // ---------------------------------------------------------------------------
  @Get('preferences/notifications')
  getNotifications(@CurrentUser() user: JwtPayload) {
    return this.single.getNotificationPrefs(user.sub);
  }

  @Put('preferences/notifications')
  @HttpCode(200)
  upsertNotifications(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateNotificationPrefsDto,
  ) {
    return this.single.upsertNotificationPrefs(user.sub, dto);
  }
}
