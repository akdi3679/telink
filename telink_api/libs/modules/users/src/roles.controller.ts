import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CurrentUser, JwtAuthGuard } from '@telink/core';
import { RolesService } from './roles.service';

class SetRoleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  role!: string;
}

@Controller('profile/roles')
@UseGuards(JwtAuthGuard)
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  get(@CurrentUser() user: { sub: string }) {
    return this.roles.getForUser(user.sub);
  }

  @Patch()
  set(@CurrentUser() user: { sub: string }, @Body() dto: SetRoleDto) {
    return this.roles.setForUser(user.sub, dto.role);
  }
}