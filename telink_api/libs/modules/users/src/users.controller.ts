import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, JwtAuthGuard, JwtPayload } from '@telink/core';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto';
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.users.getMe(user.sub);
  }

  @Patch('me')
  @HttpCode(200)
  updateMe(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    return this.users.updateMe(user.sub, dto);
  }

   /**
   * Username availability check. Throttled to 10/min per user to prevent
   * use as an enumeration oracle. The profile-completion gate (JwtAuthGuard)
   * already requires a completed profile, so anonymous probing is blocked.
   */
  @Get('username/:name/available')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async checkUsernameAvailable(@Param('name') name: string) {
    const available = await this.users.usernameAvailable(name);
    return { available };
  }
  
  @Get(':id')
  getById(
    @Param('id') id: string,
    @CurrentUser() viewer: JwtPayload,
  ) {
    return this.users.getPublic(id, viewer.sub, viewer.role);
  }
}