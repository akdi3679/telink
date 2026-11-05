import {
  Controller,
  Get,
  Headers,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Response } from 'express';
import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  /**
   * Public in dev. In production set `METRICS_TOKEN` to require
   * `Authorization: Bearer <token>`, or firewall the endpoint.
   */
  @Get()
  async get(
    @Headers('authorization') auth: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const token = process.env.METRICS_TOKEN;
    if (token) {
      const provided = auth?.replace(/^Bearer\s+/i, '');
      if (provided !== token) {
        throw new UnauthorizedException('Metrics requires bearer token');
      }
    }
    res.header('Content-Type', this.metrics.contentType);
    return this.metrics.getMetrics();
  }
}