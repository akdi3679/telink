import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ArrayMinSize, IsArray, IsString } from 'class-validator';
import { CurrentUser, JwtAuthGuard } from '@telink/core';
import { RolesService } from './roles.service';

class SetRolesDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  roles!: string[];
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
  set(
    @CurrentUser() user: { sub: string },
    @Body() dto: SetRolesDto,
  ) {
    return this.roles.setForUser(user.sub, dto.roles);
  }
}