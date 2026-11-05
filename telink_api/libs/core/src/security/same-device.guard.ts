import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { SecurityEventWriter } from './security-event-writer.service';

interface JwtUser {
  sub: string;
  sessionId?: string;
  deviceId?: string | null;
}

/**
 * SameDeviceGuard — hard-blocks sensitive actions if the client's
 * `x-device-id` header does not match the device ID bound to the JWT
 * at login. Attacker with a stolen access token cannot use it on
 * sensitive endpoints from a different device.
 *
 * Zero DB hits — deviceId is carried in the JWT.
 *
 * Apply ONLY on sensitive endpoints (password change, delete account,
 * passkey registration, session revocation, recovery code generation).
 * Do NOT apply to read endpoints (feed, profile, search) — it would
 * break legitimate multi-device use (phone + laptop).
 */
@Injectable()
export class SameDeviceGuard implements CanActivate {
  private readonly logger = new Logger(SameDeviceGuard.name);

  constructor(private readonly events: SecurityEventWriter) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtUser }>();
    const user = req.user;
    if (!user) throw new ForbiddenException('No authenticated user');

    const jwtDevice = user.deviceId ?? null;
    const headerRaw = req.headers['x-device-id'];
    const headerDevice =
      typeof headerRaw === 'string' && headerRaw.trim().length > 0
        ? headerRaw.trim()
        : null;

    if (!jwtDevice) {
      // Session was created before device binding was shipped, OR
      // client never sent x-device-id at login. Can't enforce.
      // Log + allow so we don't break existing sessions during rollout.
      // Flip to reject once everyone has re-logged in after deploy.
      await this.events.write({
        userId: user.sub,
        sessionId: user.sessionId ?? null,
        action: 'auth.device_bind.missing_jwt',
        details: { headerDevice: headerDevice ?? null },
      });
      return true;
    }

    if (!headerDevice) {
      await this.events.write({
        userId: user.sub,
        sessionId: user.sessionId ?? null,
        action: 'auth.device_bind.missing_header',
        details: { jwtDevice },
      });
      throw new ForbiddenException(
        'This action requires the device that logged in (missing x-device-id header)',
      );
    }

    if (jwtDevice !== headerDevice) {
      await this.events.write({
        userId: user.sub,
        sessionId: user.sessionId ?? null,
        action: 'auth.device_bind.mismatch',
        details: { jwtDevice, headerDevice },
      });
      this.logger.warn(
        `Device mismatch for user ${user.sub.slice(0, 8)}... jwt=${jwtDevice.slice(0, 8)}... header=${headerDevice.slice(0, 8)}...`,
      );
      throw new ForbiddenException(
        'This action must be performed on the device that logged in',
      );
    }

    return true;
  }
}