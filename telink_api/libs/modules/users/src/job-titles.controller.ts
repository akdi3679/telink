import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AllowSignupScope, JwtAuthGuard } from '@telink/core';
import { JobTitlesService } from './job-titles.service';

/**
 * Job title catalog (ESCO). Private — requires a JWT.
 *
 * Accepts both scope='access' (normal sessions) and scope='signup'
 * (short-lived token issued after email verification, used during signup
 * before the user has an access token).
 */
@Controller('profile/job-titles')
@UseGuards(JwtAuthGuard)
@AllowSignupScope()
export class JobTitlesController {
  constructor(private readonly jobTitles: JobTitlesService) {}

  @Get()
  async search(
    @Query('q') q: string,
    @Query('limit') limit?: string,
  ) {
    const lmt = limit ? Math.min(parseInt(limit, 10) || 20, 50) : 20;
    return this.jobTitles.search(q ?? '', lmt);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.jobTitles.getById(id);
  }
}