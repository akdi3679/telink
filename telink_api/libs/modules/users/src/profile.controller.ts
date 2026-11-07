import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtAuthGuard,
  JwtPayload,
  SkipProfileCheck,
} from '@telink/core';
import { ProfileService } from './profile.service';
import { ProfileCompleteDto } from './dto/profile-complete.dto';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get('me')
  @SkipProfileCheck()
  me(@CurrentUser() user: JwtPayload) {
    return this.profile.getMyProfile(user.sub);
  }

  @Get('completion')
  @SkipProfileCheck()
  completion(@CurrentUser() user: JwtPayload) {
    return this.profile.getCompletion(user.sub);
  }

  @Post('complete')
  @SkipProfileCheck()
  complete(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ProfileCompleteDto,
  ) {
    if (!user.sessionId) {
      // Should never happen for an access token — guard should enforce this.
      throw new Error('Missing sessionId in JWT');
    }
    return this.profile.complete(user.sub, dto, user.sessionId);
  }
}