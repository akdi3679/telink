import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { ProfileService } from './profile.service';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.profile.getMyProfile(user.sub);
  }

  @Get('completion')
  completion(@CurrentUser() user: JwtPayload) {
    return this.profile.getCompletion(user.sub);
  }
}