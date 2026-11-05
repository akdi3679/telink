import { Controller, Get } from '@nestjs/common';
import { BffService } from './bff.service';

@Controller('bff')
export class BffController {
  constructor(private readonly bff: BffService) {}

  /** Public — mobile reads this to decide whether to show the OIDC login button. */
  @Get('status')
  status() {
    return this.bff.status();
  }
}
