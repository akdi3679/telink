import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@telink/core';
import { JobTitlesService } from './job-titles.service';

/**
 * Job title catalog. Public read (JWT required so it's not scraped anonymously,
 * but any authenticated user can search).
 */
@Controller('profile/job-titles')
@UseGuards(JwtAuthGuard)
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