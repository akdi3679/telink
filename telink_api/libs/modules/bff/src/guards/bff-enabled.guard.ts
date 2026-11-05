import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BffService } from '../bff.service';

@Injectable()
export class BffEnabledGuard implements CanActivate {
  constructor(private readonly bff: BffService) {}

  canActivate(_ctx: ExecutionContext): boolean {
    if (!this.bff.isEnabled()) {
      throw new NotFoundException();
    }
    return true;
  }
}
